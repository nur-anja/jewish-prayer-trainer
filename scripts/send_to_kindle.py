"""Email Kindle PDFs to a Kindle address. Run by .github/workflows/send-to-kindle.yml.

Reads PRAYERS (file names without .pdf, or "all"), GMAIL_ADDRESS,
GMAIL_APP_PASSWORD and KINDLE_ADDRESS from the environment.
"""

import os
import smtplib
import sys
from email.message import EmailMessage
from pathlib import Path

KINDLE_DIR = Path(__file__).resolve().parent.parent / "processed" / "kindle"


def main():
    secrets = ("GMAIL_ADDRESS", "GMAIL_APP_PASSWORD", "KINDLE_ADDRESS")
    missing = [name for name in secrets if not os.environ.get(name)]
    if missing:
        sys.exit(f"Missing repository secrets: {', '.join(missing)}")

    available = {path.stem: path for path in sorted(KINDLE_DIR.glob("*.pdf"))}
    names = list(dict.fromkeys(os.environ.get("PRAYERS", "").split()))
    if names == ["all"]:
        names = list(available)
    unknown = [name for name in names if name not in available]
    if unknown or not names:
        sys.exit(
            f"Unknown or missing prayers: {' '.join(unknown) or '(none given)'}\n"
            f"Available: {' '.join(available)}"
        )

    sender = os.environ["GMAIL_ADDRESS"].strip()
    password = "".join(os.environ["GMAIL_APP_PASSWORD"].split())
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=60) as smtp:
        smtp.login(sender, password)
        # One message per PDF keeps each well under Gmail's size limit.
        for name in names:
            message = EmailMessage()
            message["From"] = sender
            message["To"] = os.environ["KINDLE_ADDRESS"].strip()
            message["Subject"] = name
            message.set_content("Prayer PDF attached.")
            message.add_attachment(
                available[name].read_bytes(),
                maintype="application",
                subtype="pdf",
                filename=f"{name}.pdf",
            )
            smtp.send_message(message)
            print(f"Sent {name}.pdf")


if __name__ == "__main__":
    main()
