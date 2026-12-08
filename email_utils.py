import sib_api_v3_sdk
from sib_api_v3_sdk.rest import ApiException

import os
from dotenv import load_dotenv
load_dotenv()

configuration = sib_api_v3_sdk.Configuration()
configuration.api_key['api-key'] = os.getenv('BREVO_API_KEY')


def send_email(to_email, subject, body):

    api_instance = sib_api_v3_sdk.TransactionalEmailsApi(
        sib_api_v3_sdk.ApiClient(configuration)
    )

    sender = {
        "name": "HostelHub",
        "email": "hostelhubproject@gmail.com"
    }

    to = [
        {
            "email": to_email
        }
    ]

    send_smtp_email = sib_api_v3_sdk.SendSmtpEmail(
        to=to,
        sender=sender,
        subject=subject,
        text_content=body
    )

    try:

        print("📨 Sending email to:", to_email)

        api_instance.send_transac_email(
            send_smtp_email
        )

        print(f"✅ Email sent to {to_email}")

    except ApiException as e:

        print("❌ Email Error:", e)

    except Exception as e:

        print("❌ General Email Error:", str(e))