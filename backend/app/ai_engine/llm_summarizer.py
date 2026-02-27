"""
LLM Summarizer — generates human-readable threat summaries and
recommended actions using an OpenAI-compatible API.

Falls back to a structured template-based summary when LLM is disabled
or unavailable, ensuring the service always returns useful output.
"""

import httpx
import json
from typing import Tuple

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

# ─── Prompt Template ─────────────────────────────────────────────────────────

_SYSTEM_PROMPT = """You are a senior SOC (Security Operations Center) analyst assistant.
You analyze security alerts and produce concise, actionable threat summaries.
Always respond in valid JSON only with exactly two fields:
  "threat_summary": A 2-3 sentence technical summary of the threat.
  "recommended_action": A clear, numbered list of immediate actions the analyst should take.
Do not include any markdown, code fences, or extra text."""

_USER_PROMPT_TEMPLATE = """Analyze this security alert:

Source IP:      {source_ip}
Destination IP: {destination_ip}
Event Type:     {event_type}
Port:           {port}
Severity:       {severity} (confidence: {confidence:.0%})
Anomaly Score:  {anomaly_score} (is_anomaly: {is_anomaly})
Raw Log:
{raw_log}

Provide the threat summary and recommended action."""


def _build_template_summary(
    source_ip: str,
    destination_ip: str,
    event_type: str,
    port: int | None,
    severity: str,
    is_anomaly: bool,
) -> Tuple[str, str]:
    """
    Rule-based fallback summary when LLM is disabled or unavailable.
    Always returns actionable output.
    """
    port_str = f"port {port}" if port else "an unspecified port"
    anomaly_note = " This event has been flagged as anomalous." if is_anomaly else ""

    threat_summary = (
        f"A {severity.lower()}-severity {event_type} event was detected from "
        f"{source_ip} targeting {destination_ip} on {port_str}.{anomaly_note} "
        f"This event warrants investigation based on its characteristics and severity classification."
    )

    if severity in ("High", "Critical"):
        recommended_action = (
            "1. Immediately isolate the source IP {source_ip} from the network if possible.\n"
            "2. Review firewall logs for additional connections from this source.\n"
            "3. Check destination host {dest_ip} for signs of compromise.\n"
            "4. Escalate to Tier-2 analyst and notify the incident response team.\n"
            "5. Preserve all relevant logs for forensic analysis."
        ).format(source_ip=source_ip, dest_ip=destination_ip)
    elif severity == "Medium":
        recommended_action = (
            "1. Monitor traffic from {source_ip} for the next 24 hours.\n"
            "2. Verify the legitimacy of the connection to {dest_ip} on {port_str}.\n"
            "3. Check if similar events have occurred recently using the dashboard.\n"
            "4. Update threat intelligence feeds if this is a known bad actor.\n"
            "5. Document findings in the analyst notes."
        ).format(source_ip=source_ip, dest_ip=destination_ip, port_str=port_str)
    else:
        recommended_action = (
            "1. Log and acknowledge this low-severity event.\n"
            "2. Correlate with other recent alerts from the same source.\n"
            "3. Update alert status to 'Investigating' if further review is needed.\n"
            "4. No immediate escalation required unless pattern repeats."
        )

    return threat_summary, recommended_action


async def generate_threat_summary(
    source_ip: str,
    destination_ip: str,
    event_type: str,
    port: int | None,
    raw_log: str,
    severity: str,
    confidence: float,
    anomaly_score: float,
    is_anomaly: bool,
) -> Tuple[str, str]:
    """
    Generate a threat summary and recommended action.

    Tries the configured LLM first; falls back to template if:
      - LLM_ENABLED is False
      - API key is missing
      - LLM call fails (network error, rate limit, etc.)

    Returns:
        (threat_summary: str, recommended_action: str)
    """
    if not settings.LLM_ENABLED or not settings.LLM_API_KEY:
        logger.debug("LLM disabled or API key missing — using template summary.")
        return _build_template_summary(
            source_ip, destination_ip, event_type, port, severity, is_anomaly
        )

    user_prompt = _USER_PROMPT_TEMPLATE.format(
        source_ip=source_ip,
        destination_ip=destination_ip,
        event_type=event_type,
        port=port or "N/A",
        severity=severity,
        confidence=confidence,
        anomaly_score=anomaly_score,
        is_anomaly=is_anomaly,
        raw_log=raw_log[:1500],  # Cap log size to avoid excessive tokens
    )

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{settings.LLM_API_BASE}/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.LLM_MODEL,
                    "messages": [
                        {"role": "system", "content": _SYSTEM_PROMPT},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.2,
                    "max_tokens": 512,
                    "response_format": {"type": "json_object"},
                },
            )
            response.raise_for_status()

        data = response.json()
        content = data["choices"][0]["message"]["content"]
        parsed = json.loads(content)

        threat_summary = parsed.get("threat_summary", "Summary unavailable.")
        recommended_action = parsed.get("recommended_action", "No action specified.")

        logger.info(f"LLM summary generated for {event_type} from {source_ip}")
        return threat_summary, recommended_action

    except httpx.HTTPStatusError as exc:
        logger.warning(f"LLM API HTTP error {exc.response.status_code}: falling back to template.")
    except httpx.RequestError as exc:
        logger.warning(f"LLM API connection error: {exc}: falling back to template.")
    except (KeyError, json.JSONDecodeError) as exc:
        logger.warning(f"LLM response parsing failed: {exc}: falling back to template.")
    except Exception as exc:
        logger.error(f"Unexpected LLM error: {exc}: falling back to template.")

    return _build_template_summary(
        source_ip, destination_ip, event_type, port, severity, is_anomaly
    )
