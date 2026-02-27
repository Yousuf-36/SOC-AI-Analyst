"""
Database Seed Script.
Creates:
  - An initial admin user
  - Sample analyst users
  - 20 sample security alerts for demo/testing

Usage:
    # From backend/ directory:
    python seed.py

Environment:
    Reads DATABASE_URL from .env or environment variables.
"""

import asyncio
import random
from datetime import datetime, timezone, timedelta

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.core.config import settings
from app.core.logging import setup_logging
from app.models.user import User, UserRole
from app.models.alert import Alert, AlertSeverity, AlertStatus
from app.models import Base
from app.security.auth import hash_password

setup_logging()

# ─── Sample Data ─────────────────────────────────────────────────────────────

SAMPLE_EVENTS = [
    ("SSH Brute Force",         "192.168.1.50",  "10.0.0.1",   22,   "Multiple failed SSH login attempts from 192.168.1.50 — 847 attempts in 5 minutes.",      "High",     True),
    ("SQL Injection Attempt",   "203.0.113.42",  "10.0.0.20",  80,   "SQLi payload detected in HTTP POST to /api/login. Payload: ' OR 1=1 --",                  "High",     False),
    ("RCE Attempt",             "198.51.100.77", "10.0.0.15",  8080, "Remote code execution attempt via deserialization vulnerability. Payload: base64 encoded bash reverse shell.", "Critical", True),
    ("Port Scan",               "172.16.0.5",    "10.0.0.0",   None, "Nmap SYN scan detected from 172.16.0.5. 1024 ports probed in 30 seconds.",                 "Medium",   False),
    ("Data Exfiltration",       "10.0.0.30",     "93.184.216.34",443, "Large outbound data transfer: 2.3 GB to external IP over HTTPS. Unusual for this host.",  "Critical", True),
    ("Malware Download",        "10.0.0.22",     "185.220.101.1",80,  "HTTP download of known malware hash: a3f8b2c1d4e5f6a7. Destination blocked by firewall.", "Critical", True),
    ("Failed Login",            "203.0.113.1",    "10.0.0.5",  443,  "10 failed login attempts to admin panel within 2 minutes.",                                "Low",      False),
    ("Unauthorized Access",     "10.0.0.8",      "10.0.0.100", 3389, "RDP connection to server from unauthorized workstation outside business hours.",            "High",     False),
    ("DNS Enumeration",         "192.168.1.200", "8.8.8.8",    53,   "Suspicious DNS zone transfer attempt. 500+ queries in 60 seconds.",                        "Medium",   False),
    ("Policy Violation",        "10.0.0.45",     "0.0.0.0",    None, "User attempting to install unauthorized software. Event: msiexec /i malicious.msi",        "Low",      False),
    ("Lateral Movement",        "10.0.0.50",     "10.0.0.60",  445,  "SMB share enumeration and credential relay detected. PsExec execution on remote host.",    "High",     True),
    ("XSS Attempt",             "45.33.32.156",  "10.0.0.20",  80,   "Reflected XSS payload in query parameter: <script>document.location='evil.com'</script>",  "Medium",   False),
    ("Privilege Escalation",    "10.0.0.35",     "10.0.0.1",   None, "Sudo privilege escalation detected. User 'analyst' gained root via misconfigured sudoers.", "High",     True),
    ("HTTP Flood",              "198.51.100.10", "10.0.0.20",  80,   "HTTP flood: 50,000 requests/second from single IP. Service degradation observed.",          "Medium",   True),
    ("Suspicious Process",      "10.0.0.18",     "10.0.0.1",   None, "mimikatz.exe execution detected. LSASS memory dump in progress.",                           "Critical", True),
    ("Normal Traffic",          "10.0.0.11",     "8.8.8.8",    53,   "Routine DNS query: resolve api.company.com. PTR record lookup.",                            "Low",      False),
    ("Routine Backup",          "10.0.0.100",    "10.0.0.200", 22,   "Scheduled nightly backup via rsync over SSH. 4.5 GB transferred.",                          "Low",      False),
    ("SSH Brute Force",         "45.33.32.100",  "10.0.0.2",   22,   "SSH brute force from Tor exit node. 2300 password attempts.",                               "High",     True),
    ("Malware Download",        "10.0.0.66",     "104.21.14.232",443,"TLS-encrypted download flagged by threat intel. Hash matches Cobalt Strike beacon.",         "Critical", True),
    ("Port Scan",               "192.168.1.55",  "10.0.0.0",   None, "Internal host performing network discovery scan. Possible post-exploitation recon.",         "Medium",   True),
]

SEVERITY_ENUM_MAP = {
    "Low": AlertSeverity.low, "Medium": AlertSeverity.medium,
    "High": AlertSeverity.high, "Critical": AlertSeverity.critical,
}

STATUS_SEQUENCE = [AlertStatus.open, AlertStatus.open, AlertStatus.investigating, AlertStatus.closed]


async def seed(engine):
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # ── Users ──────────────────────────────────────────────────────────────
        print("  Creating users...")

        # Check if admin already exists
        existing = await session.scalar(select(User).where(User.username == "admin"))
        if not existing:
            admin = User(
                username="admin",
                email="admin@soc.local",
                hashed_password=hash_password("Admin123"),
                role=UserRole.admin,
                is_active=True,
            )
            analyst1 = User(
                username="analyst1",
                email="analyst1@soc.local",
                hashed_password=hash_password("Analyst123"),
                role=UserRole.analyst,
                is_active=True,
            )
            analyst2 = User(
                username="analyst2",
                email="analyst2@soc.local",
                hashed_password=hash_password("Analyst456"),
                role=UserRole.analyst,
                is_active=True,
            )
            session.add_all([admin, analyst1, analyst2])
            await session.flush()
            print("    ✅ Created: admin, analyst1, analyst2")
        else:
            print("    ⚠️  Users already exist, skipping.")

        # ── Alerts ─────────────────────────────────────────────────────────────
        existing_count = await session.scalar(
            select(Alert).limit(1)
        )
        if existing_count:
            print("    ⚠️  Alerts already exist, skipping seed alerts.")
        else:
            print("  Creating sample alerts...")
            base_time = datetime.now(timezone.utc) - timedelta(hours=23)

            for i, (event_type, src_ip, dst_ip, port, raw_log, severity, is_anomaly) in enumerate(SAMPLE_EVENTS):
                status = STATUS_SEQUENCE[i % len(STATUS_SEQUENCE)]
                alert_time = base_time + timedelta(minutes=i * 67 + random.randint(0, 30))

                alert = Alert(
                    source_ip=src_ip,
                    destination_ip=dst_ip,
                    event_type=event_type,
                    port=port,
                    raw_log=raw_log,
                    timestamp=alert_time,
                    predicted_severity=SEVERITY_ENUM_MAP[severity],
                    confidence_score=round(random.uniform(0.72, 0.97), 4),
                    anomaly_score=round(random.uniform(-0.35, -0.05) if is_anomaly else random.uniform(-0.09, 0.0), 4),
                    is_anomaly=is_anomaly,
                    threat_summary=f"A {severity.lower()}-severity {event_type.lower()} event was detected. "
                                   f"Source {src_ip} targeted {dst_ip}{'on port ' + str(port) if port else ''}. "
                                   f"{'This event has been flagged as anomalous and warrants immediate investigation.' if is_anomaly else 'Standard monitoring procedures apply.'}",
                    recommended_action=(
                        "1. Isolate source IP immediately.\n2. Review firewall logs.\n3. Escalate to Tier-2.\n4. Preserve logs for forensics."
                        if severity in ("High", "Critical") else
                        "1. Monitor source IP.\n2. Verify legitimacy of connection.\n3. Document findings."
                    ),
                    status=status,
                    analyst_notes="Seeded sample alert." if status != AlertStatus.open else None,
                    created_at=alert_time,
                )
                session.add(alert)

            await session.flush()
            print(f"    ✅ Created {len(SAMPLE_EVENTS)} sample alerts.")

        await session.commit()
        print("\n✅ Seed complete!")
        print("\n  Credentials:")
        print("    Admin   → username: admin     / password: Admin123")
        print("    Analyst → username: analyst1  / password: Analyst123")
        print("    Analyst → username: analyst2  / password: Analyst456")


async def main():
    print(f"\n🌱 Seeding database: {settings.DATABASE_URL}\n")
    engine = create_async_engine(settings.DATABASE_URL, echo=False)

    # Ensure all tables exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    await seed(engine)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
