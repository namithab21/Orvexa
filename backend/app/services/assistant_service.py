"""Talk-to-ScamSense Interactive AI Safety Assistant with 8 Grounded Workflows."""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from uuid import uuid4

from sqlalchemy.orm import Session

from app.ai.pipeline import run_fraud_analysis
from app.core.security import validate_language_code, validate_text_input
from app.models.db_models import AnalysisRecord, AssistantSession
from app.schemas.analysis import LanguageCode
from app.schemas.assistant import AssistantChatResponse, AssistantMessage

# Scenario workflow definitions (en, kn, hi) — strictly grounded in safety protocols, never promises recovery
_WORKFLOW_RESPONSES: Dict[str, Dict[str, object]] = {
    "transferred_money": {
        "emergency": True,
        "reply": {
            "en": "Act immediately — every minute matters. Do not send any more money, even if they promise a refund or threaten you. Contact your bank or UPI app right away to report unauthorized/fraudulent transfer, call India's National Cyber Crime Helpline 1930 immediately to freeze the transaction trail, and submit a complaint at cybercrime.gov.in. Note that recovery depends on how quickly funds can be flagged by law enforcement and banks.",
            "kn": "ತಕ್ಷಣ ಕ್ರಮ ಕೈಗೊಳ್ಳಿ — ಪ್ರತಿ ನಿಮಿಷವೂ ಮುಖ್ಯ. ಮರುಪಾವತಿಯ ಭರವಸೆ ನೀಡಿದರೂ ಅಥವಾ ಬೆದರಿಸಿದರೂ ಇನ್ನಷ್ಟು ಹಣ ಕಳುಹಿಸಬೇಡಿ. ತಕ್ಷಣ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಅಥವಾ UPI ಆ್ಯಪ್‌ಗೆ ತಿಳಿಸಿ, ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ಸಹಾಯವಾಣಿ 1930 ಗೆ ಕರೆ ಮಾಡಿ, ಮತ್ತು cybercrime.gov.in ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ.",
            "hi": "तुरंत कार्रवाई करें — हर मिनट महत्वपूर्ण है। रिफंड के वादे या धमकी के बावजूद और पैसे न भेजें। तुरंत अपने बैंक या UPI ऐप पर धोखाधड़ी की रिपोर्ट करें, राष्ट्रीय साइबर अपराध हेल्पलाइन 1930 पर कॉल करके खाते को फ्रीज करने का अनुरोध करें, और cybercrime.gov.in पर शिकायत दर्ज करें।",
        },
        "steps": {
            "en": [
                "Call 1930 immediately with the transaction ID, UTR number, date, and amount.",
                "Report the fraud in your UPI app / bank fraud helpline to freeze outgoing channels.",
                "File an official complaint at https://cybercrime.gov.in and keep screenshots/SMS alerts.",
                "Block the scammer's number and do not pay any 'recovery' or 'release' fee.",
            ],
            "kn": [
                "ವಹಿವಾಟು ID (UTR), ದಿನಾಂಕ ಮತ್ತು ಮೊತ್ತದೊಂದಿಗೆ ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ.",
                "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಸಹಾಯವಾಣಿ ಅಥವಾ UPI ಆ್ಯಪ್‌ನಲ್ಲಿ ತಕ್ಷಣ ವಂಚನೆ ವರದಿ ಮಾಡಿ.",
                "https://cybercrime.gov.in ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ ಮತ್ತು ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳನ್ನು ಉಳಿಸಿ.",
                "ಮರುಪಾವತಿಗಾಗಿ ಯಾರಿಗೂ ಹೆಚ್ಚುವರಿ ಶುಲ್ಕ ಪಾವತಿಸಬೇಡಿ.",
            ],
            "hi": [
                "ट्रांजेक्शन ID (UTR), तारीख और राशि के साथ तुरंत 1930 पर कॉल करें।",
                "अपने बैंक की फ्रॉड हेल्पलाइन या UPI ऐप में तुरंत लेनदेन की रिपोर्ट करें।",
                "https://cybercrime.gov.in पर शिकायत दर्ज करें और सभी स्क्रीनशॉट सुरक्षित रखें।",
                "पैसे वापस दिलाने के नाम पर किसी को भी कोई अतिरिक्त शुल्क न दें।",
            ],
        },
    },
    "shared_otp": {
        "emergency": True,
        "reply": {
            "en": "Act immediately. Contact your bank through its official customer care number (on the back of your card or official app) and request that your account, card, or UPI access be secured right away. Check your recent balance and mini-statement. If any money has been debited, call 1930 immediately and report at cybercrime.gov.in. Please do not share the OTP or any secret details here.",
            "kn": "ತಕ್ಷಣ ಕ್ರಮ ಕೈಗೊಳ್ಳಿ. ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ನ ಅಧಿಕೃತ ಸಹಾಯವಾಣಿಗೆ ಕರೆ ಮಾಡಿ ಖಾತೆ, ಕಾರ್ಡ್ ಅಥವಾ UPI ಪ್ರವೇಶವನ್ನು ತಕ್ಷಣ ತಡೆಹಿಡಿಯಲು ಕೇಳಿ. ಇತ್ತೀಚಿನ ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ. ಹಣ ಕಡಿತವಾಗಿದ್ದರೆ ತಕ್ಷಣ 1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು cybercrime.gov.in ನಲ್ಲಿ ದೂರು ನೀಡಿ.",
            "hi": "तुरंत कार्रवाई करें। अपने बैंक के आधिकारिक कस्टमर केयर नंबर पर कॉल करके तुरंत अपना खाता, कार्ड या UPI ब्लॉक/सुरक्षित करवाएं। अपना बैलेंस जांचें। यदि पैसे कटे हैं, तो तुरंत 1930 पर कॉल करें और cybercrime.gov.in पर रिपोर्ट करें। कृपया यहां कोई OTP या गोपनीय जानकारी न लिखें।",
        },
        "steps": {
            "en": [
                "Call your bank's official 24x7 fraud/helpline number immediately to freeze debit/netbanking.",
                "Check your account statement for unauthorized transactions.",
                "If money was lost, call 1930 immediately and file a report at https://cybercrime.gov.in.",
                "Change your netbanking and email passwords from a safe device.",
            ],
            "kn": [
                "ತಕ್ಷಣ ಬ್ಯಾಂಕ್ ಅಧಿಕೃತ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ ನೆಟ್‌ಬ್ಯಾಂಕಿಂಗ್/ಕಾರ್ಡ್ ತಡೆಹಿಡಿಯಿರಿ.",
                "ಅನಧಿಕೃತ ವಹಿವಾಟು ನಡೆದಿದೆಯೇ ಎಂದು ಖಾತೆ ವಿವರ ಪರಿಶೀಲಿಸಿ.",
                "ಹಣ ಕಡಿತವಾಗಿದ್ದರೆ 1930 ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.",
            ],
            "hi": [
                "तुरंत बैंक के आधिकारिक 24x7 हेल्पलाइन नंबर पर कॉल कर खाता/कार्ड सुरक्षित कराएं।",
                "खाते के स्टेटमेंट में किसी अनजान लेनदेन की जांच करें।",
                "पैसा कटने पर तुरंत 1930 पर कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें।",
            ],
        },
    },
    "shared_credentials": {
        "emergency": True,
        "reply": {
            "en": "Secure your accounts right now. If you entered your netbanking password, UPI PIN, ATM PIN, or card CVV on a fake page or shared them with a caller, immediately block your card/UPI through your bank's official app or helpline and change all affected passwords. Monitor your statements and call 1930 if any unauthorized transaction occurs.",
            "kn": "ತಕ್ಷಣ ನಿಮ್ಮ ಖಾತೆಗಳನ್ನು ಸುರಕ್ಷಿತಗೊಳಿಸಿ. ನೀವು ನಕಲಿ ವೆಬ್‌ಸೈಟ್ ಅಥವಾ ಕರೆಗಾರರಿಗೆ ಪಾಸ್‌ವರ್ಡ್, UPI ಪಿನ್ ಅಥವಾ ಕಾರ್ಡ್ ವಿವರ ನೀಡಿದ್ದರೆ, ತಕ್ಷಣ ಬ್ಯಾಂಕ್ ಅಧಿಕೃತ ಆ್ಯಪ್ ಮೂಲಕ ಕಾರ್ಡ್/UPI ಬ್ಲಾಕ್ ಮಾಡಿ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
            "hi": "तुरंत अपने खाते सुरक्षित करें। यदि आपने नकली पेज या कॉलर को नेटबैंकिंग पासवर्ड, UPI पिन या कार्ड CVV दिया है, तो तुरंत बैंक के आधिकारिक ऐप या हेल्पलाइन से कार्ड/UPI ब्लॉक करें और सभी पासवर्ड बदलें।",
        },
        "steps": {
            "en": [
                "Freeze or block your debit/credit card and disable international/online transactions via your official banking app.",
                "Reset your UPI PIN, netbanking password, and email password immediately.",
                "Call your bank's official helpline to place a temporary hold if needed.",
                "If any money is debited, call 1930 and report at https://cybercrime.gov.in.",
            ],
            "kn": [
                "ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಕಾರ್ಡ್ ಬ್ಲಾಕ್ ಮಾಡಿ ಮತ್ತು ಆನ್‌ಲೈನ್ ವಹಿವಾಟು ನಿಲ್ಲಿಸಿ.",
                "UPI ಪಿನ್ ಮತ್ತು ನೆಟ್‌ಬ್ಯಾಂಕಿಂಗ್ ಪಾಸ್‌ವರ್ಡ್ ತಕ್ಷಣ ಬದಲಾಯಿಸಿ.",
                "ಅನಧಿಕೃತ ವಹಿವಾಟು ಕಂಡುಬಂದರೆ 1930 ಗೆ ಕರೆ ಮಾಡಿ.",
            ],
            "hi": [
                "आधिकारिक बैंक ऐप से तुरंत अपना कार्ड ब्लॉक करें और ऑनलाइन लेनदेन बंद करें।",
                "UPI पिन और नेटबैंकिंग पासवर्ड तुरंत बदलें।",
                "कोई भी अनजान लेनदेन दिखने पर तुरंत 1930 पर कॉल करें।",
            ],
        },
    },
    "installed_app": {
        "emergency": True,
        "reply": {
            "en": "Disconnect your phone from mobile data and Wi-Fi right away so remote access is cut off. Apps like AnyDesk, TeamViewer, QuickSupport, or unknown APK files can let scammers see your screen and SMS OTPs. Uninstall the suspicious app immediately, do not open banking apps while connected, and notify your bank if you opened any payment app during the call.",
            "kn": "ತಕ್ಷಣ ನಿಮ್ಮ ಫೋನಿನ ಮೊಬೈಲ್ ಡೇಟಾ ಮತ್ತು Wi-Fi ಆಫ್ ಮಾಡಿ. ಅಪರಿಚಿತ APK ಅಥವಾ ಸ್ಕ್ರೀನ್-ಶೇರಿಂಗ್ ಆ್ಯಪ್‌ಗಳು ವಂಚಕರಿಗೆ ನಿಮ್ಮ ಪರದೆ ಮತ್ತು OTP ನೋಡಲು ಅವಕಾಶ ನೀಡುತ್ತವೆ. ತಕ್ಷಣ ಆ ಆ್ಯಪ್ ಅನ್ನು ಅನ್‌ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ ಮತ್ತು ಅಗತ್ಯವಿದ್ದರೆ ಬ್ಯಾಂಕ್‌ಗೆ ತಿಳಿಸಿ.",
            "hi": "तुरंत अपने फोन का मोबाइल डेटा और Wi-Fi बंद कर दें ताकि रिमोट कंट्रोल टूट जाए। AnyDesk, TeamViewer या अनजान APK ऐप ठगों को आपकी स्क्रीन और OTP दिखा सकते हैं। तुरंत उस संदिग्ध ऐप को अनइंस्टॉल करें और बैंक को सूचित करें।",
        },
        "steps": {
            "en": [
                "Turn off Wi-Fi and Mobile Data (or enable Airplane Mode) immediately.",
                "Go to Settings > Apps and uninstall the unknown APK or screen-sharing app (AnyDesk/TeamViewer/QuickSupport).",
                "Check Settings > Accessibility / Device Admin Apps and revoke permissions for unfamiliar apps.",
                "Turn internet back on only after removal, run a security scan, and change banking passwords from another clean device.",
            ],
            "kn": [
                "ತಕ್ಷಣ Wi-Fi ಮತ್ತು ಮೊಬೈಲ್ ಡೇಟಾ ಆಫ್ ಮಾಡಿ (ಏರ್‌ಪ್ಲೇನ್ ಮೋಡ್ ಆನ್ ಮಾಡಿ).",
                "Settings > Apps ಗೆ ಹೋಗಿ ಅಪರಿಚಿತ APK ಅಥವಾ ಸ್ಕ್ರೀನ್-ಶೇರಿಂಗ್ ಆ್ಯಪ್ ಅನ್‌ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿ.",
                "ಅನುಮಾನಾಸ್ಪದ ಆ್ಯಪ್‌ಗಳಿಗೆ ನೀಡಿದ Accessibility ಅನುಮತಿ ತೆಗೆದುಹಾಕಿ.",
                "ಬೇರೆ ಸುರಕ್ಷಿತ ಫೋನ್‌ನಿಂದ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
            ],
            "hi": [
                "तुरंत Wi-Fi और मोबाइल डेटा बंद करें (या एयरप्लेन मोड चालू करें)।",
                "Settings > Apps में जाकर अनजान APK या स्क्रीन-शेयरिंग ऐप को अनइंस्टॉल करें।",
                "Accessibility और Device Admin सेटिंग्स से संदिग्ध ऐप्स की अनुमति हटाएं।",
                "दूसरे सुरक्षित डिवाइस से अपने बैंकिंग पासवर्ड बदलें।",
            ],
        },
    },
    "clicked_link": {
        "emergency": False,
        "reply": {
            "en": "Clicking a link alone usually does not compromise your bank account unless you entered passwords, OTPs, card details, or downloaded a file. Close the webpage immediately, clear browser history/cache if needed, and ensure nothing was downloaded. If you entered any login details on that page, change your password right away.",
            "kn": "ನೀವು ಆ ಲಿಂಕ್‌ನಲ್ಲಿ ಪಾಸ್‌ವರ್ಡ್, OTP, ಕಾರ್ಡ್ ವಿವರಗಳನ್ನು ನಮೂದಿಸದಿದ್ದರೆ ಅಥವಾ ಯಾವುದೇ ಫೈಲ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡದಿದ್ದರೆ ಸಾಮಾನ್ಯವಾಗಿ ತೊಂದರೆಯಾಗುವುದಿಲ್ಲ. ತಕ್ಷಣ ಆ ಪುಟವನ್ನು ಮುಚ್ಚಿ. ವಿವರ ನಮೂದಿಸಿದ್ದರೆ ತಕ್ಷಣ ಪಾಸ್‌ವರ್ಡ್ ಬದಲಾಯಿಸಿ.",
            "hi": "केवल लिंक पर क्लिक करने से आमतौर पर खाता हैक नहीं होता, जब तक कि आपने वहां कोई पासवर्ड, OTP, कार्ड विवरण न भरा हो या कोई फाइल डाउनलोड न की हो। तुरंत उस वेबपेज को बंद करें। यदि आपने कोई जानकारी भरी है, तो तुरंत पासवर्ड बदलें।",
        },
        "steps": {
            "en": [
                "Close the browser tab immediately without typing anything further.",
                "Check your browser Downloads folder and delete any unexpected file (especially .apk) without opening it.",
                "If you typed any password or PIN on the site, change it immediately on the real official app.",
            ],
            "kn": [
                "ಯಾವುದೇ ವಿವರ ನಮೂದಿಸದೆ ತಕ್ಷಣ ಬ್ರೌಸರ್ ಟ್ಯಾಬ್ ಮುಚ್ಚಿ.",
                "Downloads ಫೋಲ್ಡರ್ ಪರಿಶೀಲಿಸಿ ಅಪರಿಚಿತ ಫೈಲ್ ಇದ್ದರೆ ತೆರೆಯದೆ ಅಳಿಸಿ.",
                "ಯಾವುದಾದರೂ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿದ್ದರೆ ಅಧಿಕೃತ ಆ್ಯಪ್‌ನಲ್ಲಿ ಬದಲಾಯಿಸಿ.",
            ],
            "hi": [
                "आगे कुछ भी टाइप किए बिना तुरंत ब्राउज़र टैब बंद कर दें।",
                "Downloads फ़ोल्डर जांचें और किसी भी अनजान फाइल (खासकर .apk) को बिना खोले डिलीट करें।",
                "यदि आपने कोई पासवर्ड या पिन डाला है, तो तुरंत आधिकारिक ऐप पर जाकर उसे बदलें।",
            ],
        },
    },
    "threatening_call": {
        "emergency": True,
        "reply": {
            "en": "Hang up immediately. This strongly matches a 'Digital Arrest' or extortion impersonation scam. Genuine Indian Police, CBI, ED, Customs, or TRAI officers NEVER interrogate citizens over WhatsApp/Skype video calls, NEVER force you to stay on camera, and NEVER ask you to transfer money for verification. Talk to a trusted family member right now.",
            "kn": "ತಕ್ಷಣ ಕರೆಯನ್ನು ಕಡಿತಗೊಳಿಸಿ. ಇದು 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್' ಅಥವಾ ಬೆದರಿಕೆ ವಂಚನೆಯ ಸ್ಪಷ್ಟ ಲಕ್ಷಣವಾಗಿದೆ. ನಿಜವಾದ ಪೊಲೀಸ್, CBI, ಕಸ್ಟಮ್ಸ್ ಅಥವಾ TRAI ಅಧಿಕಾರಿಗಳು WhatsApp/Skype ವೀಡಿಯೊ ಕರೆಯಲ್ಲಿ ವಿಚಾರಣೆ ನಡೆಸುವುದಿಲ್ಲ ಮತ್ತು ಪರಿಶೀಲನೆಗೆ ಹಣ ಕೇಳುವುದಿಲ್ಲ.",
            "hi": "तुरंत कॉल काट दें। यह स्पष्ट रूप से 'डिजिटल अरेस्ट' या धमकी देकर वसूली करने का घोटाला है। असली भारतीय पुलिस, CBI, ED, कस्टम या TRAI अधिकारी कभी WhatsApp/Skype वीडियो कॉल पर पूछताछ नहीं करते और न ही वेरिफिकेशन के लिए पैसे मांगते हैं। तुरंत परिवार के किसी सदस्य से बात करें।",
        },
        "steps": {
            "en": [
                "Disconnect the call or video chat immediately — do not argue or try to prove your innocence to them.",
                "Do not follow orders to stay alone or lock your door; speak with family or friends immediately.",
                "Never transfer money to any 'RBI safe account', 'court escrow', or 'clearance account'.",
                "Report the caller number on Sanchar Saathi Chakshu or call 1930.",
            ],
            "kn": [
                "ತಕ್ಷಣ ಕರೆ ಕಡಿತಗೊಳಿಸಿ; ಅವರೊಂದಿಗೆ ವಾದ ಮಾಡಬೇಡಿ.",
                "ಕುಟುಂಬದವರೊಂದಿಗೆ ತಕ್ಷಣ ಮಾತನಾಡಿ, ಒಬ್ಬರೇ ಭಯಪಡಬೇಡಿ.",
                "ಯಾವುದೇ 'ಸುರಕ್ಷಿತ ಖಾತೆ'ಗೆ ಹಣ ವರ್ಗಾಯಿಸಬೇಡಿ.",
                "1930 ಗೆ ಕರೆ ಮಾಡಿ ಅಥವಾ cybercrime.gov.in ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ.",
            ],
            "hi": [
                "तुरंत कॉल या वीडियो चैट बंद करें — उनसे बहस करने की जरूरत नहीं है।",
                "परिवार से बात छिपाने के दबाव में न आएं, तुरंत अपनों को बताएं।",
                "किसी भी 'RBI सेफ अकाउंट' या 'वेरिफिकेशन अकाउंट' में पैसे न भेजें।",
                "1930 पर कॉल करें या संचार साथी चक्षु पोर्टल पर नंबर रिपोर्ट करें।",
            ],
        },
    },
    "shared_personal_info": {
        "emergency": False,
        "reply": {
            "en": "Sharing Aadhaar, PAN, address, or selfie photos does not directly move money out of your bank without OTPs or credentials, but scammers may try to misuse KYC documents for impersonation or SIM/loan fraud. Stay alert for unauthorized loan alerts, verify your credit report periodically, and report the incident if you suspect identity misuse.",
            "kn": "ಆಧಾರ್, ಪ್ಯಾನ್ ಅಥವಾ ವಿಳಾಸ ಹಂಚಿಕೊಂಡ ಮಾತ್ರಕ್ಕೆ OTP ಇಲ್ಲದೆ ಬ್ಯಾಂಕ್‌ನಿಂದ ಹಣ ಹೋಗುವುದಿಲ್ಲ, ಆದರೆ ವಂಚಕರು ಗುರುತು ದುರುಪಯೋಗ ಮಾಡಿಕೊಳ್ಳಲು ಪ್ರಯತ್ನಿಸಬಹುದು. ಅನಧಿಕೃತ ಸಾಲ ಅಥವಾ ಸಿಮ್ ಎಚ್ಚರಿಕೆಗಳ ಬಗ್ಗೆ ಎಚ್ಚರದಿಂದಿರಿ.",
            "hi": "केवल आधार, पैन या पता साझा करने से बिना OTP या पिन के बैंक से पैसे नहीं निकलते, लेकिन ठग पहचान का गलत इस्तेमाल करने की कोशिश कर सकते हैं। किसी भी अनजान लोन या सिम अलर्ट पर नजर रखें और संदेह होने पर रिपोर्ट करें।",
        },
        "steps": {
            "en": [
                "Monitor SMS and email alerts for any unfamiliar SIM activations or loan inquiries.",
                "Enable Aadhaar biometric lock via the official mAadhaar app / uidai.gov.in.",
                "Check active mobile numbers registered in your name at tafcop.sancharsaathi.gov.in.",
            ],
            "kn": [
                "ಅನಧಿಕೃತ ಸಿಮ್ ಅಥವಾ ಸಾಲದ SMS ಎಚ್ಚರಿಕೆಗಳನ್ನು ಗಮನಿಸಿ.",
                "mAadhaar ಆ್ಯಪ್ ಅಥವಾ uidai.gov.in ನಲ್ಲಿ ಆಧಾರ್ ಬಯೋಮೆಟ್ರಿಕ್ ಲಾಕ್ ಆನ್ ಮಾಡಿ.",
                "tafcop.sancharsaathi.gov.in ನಲ್ಲಿ ನಿಮ್ಮ ಹೆಸರಿನಲ್ಲಿರುವ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
            ],
            "hi": [
                "अनजान सिम कार्ड या लोन से जुड़े SMS अलर्ट पर नजर रखें।",
                "आधिकारिक mAadhaar ऐप या uidai.gov.in से अपना आधार बायोमेट्रिक लॉक चालू करें।",
                "tafcop.sancharsaathi.gov.in पर अपने नाम पर जारी मोबाइल नंबरों की जांच करें।",
            ],
        },
    },
    "otp_request": {
        "emergency": False,
        "reply": {
            "en": "Do not share your OTP. A legitimate bank representative, delivery agent, or government officer should never ask you to disclose your banking OTP or PIN. Stop communicating with the sender and verify independently using your bank's official contact details.",
            "kn": "ನಿಮ್ಮ OTP ಅನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ಯಾವುದೇ ನಿಜವಾದ ಬ್ಯಾಂಕ್ ಅಧಿಕಾರಿ ಅಥವಾ ಸರ್ಕಾರಿ ಸಿಬ್ಬಂದಿ ನಿಮ್ಮ OTP ಅಥವಾ ಪಿನ್ ಕೇಳುವುದಿಲ್ಲ. ತಕ್ಷಣ ಸಂವಾದ ನಿಲ್ಲಿಸಿ ಮತ್ತು ಬ್ಯಾಂಕ್ ಅಧಿಕೃತ ನಂಬರ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ.",
            "hi": "अपना OTP बिल्कुल साझा न करें। कोई भी असली बैंक प्रतिनिधि या सरकारी अधिकारी आपसे OTP या पिन नहीं मांगता। भेजने वाले से बात बंद करें और बैंक के आधिकारिक नंबर से जांच करें।",
        },
        "steps": {
            "en": [
                "Do not read out, forward, or type the OTP anywhere.",
                "Block and report the sender's phone number or messaging account.",
                "Verify your account status only inside your official banking app.",
            ],
            "kn": [
                "OTP ಅನ್ನು ಯಾರಿಗೂ ಓದಿ ಹೇಳಬೇಡಿ ಅಥವಾ ಫಾರ್ವರ್ಡ್ ಮಾಡಬೇಡಿ.",
                "ಕಳುಹಿಸಿದವರ ನಂಬರ್ ಬ್ಲಾಕ್ ಮಾಡಿ.",
                "ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಮಾತ್ರ ಖಾತೆ ಪರಿಶೀಲಿಸಿ.",
            ],
            "hi": [
                "OTP किसी को पढ़कर न बताएं और न ही मैसेज फॉरवर्ड करें।",
                "भेजने वाले का नंबर ब्लॉक करें।",
                "केवल आधिकारिक बैंक ऐप में अपने खाते की स्थिति जांचें।",
            ],
        },
    },
    "received_message": {
        "emergency": False,
        "reply": {
            "en": "You are safe as long as you have not clicked links, shared OTPs/PINs, or sent money. This message shows common manipulation cues designed to make you react quickly without checking. Do not reply to the sender — verify directly through the official website or app.",
            "kn": "ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಲಿಂಕ್ ಒತ್ತದಿದ್ದರೆ, OTP/ಪಿನ್ ನೀಡದಿದ್ದರೆ ಅಥವಾ ಹಣ ಕಳುಹಿಸದಿದ್ದರೆ ನೀವು ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಿ. ಕಳುಹಿಸಿದವರಿಗೆ ಉತ್ತರಿಸಬೇಡಿ ಮತ್ತು ಅಧಿಕೃತ ಆ್ಯಪ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ.",
            "hi": "जब तक आपने किसी लिंक पर क्लिक नहीं किया, OTP/पिन साझा नहीं किया या पैसे नहीं भेजे हैं, आप सुरक्षित हैं। भेजने वाले को जवाब न दें और केवल आधिकारिक वेबसाइट या ऐप से जांच करें।",
        },
        "steps": {
            "en": [
                "Do not reply, click embedded links, or call phone numbers listed inside the message.",
                "Verify directly via the official app or helpline printed on your card/bill.",
                "Block the sender and report suspicious SMS/calls on Sanchar Saathi Chakshu.",
            ],
            "kn": [
                "ಸಂದೇಶಕ್ಕೆ ಉತ್ತರಿಸಬೇಡಿ ಮತ್ತು ಅದರಲ್ಲಿರುವ ಲಿಂಕ್/ನಂಬರ್ ಬಳಸಬೇಡಿ.",
                "ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ಕಾರ್ಡ್ ಮೇಲಿರುವ ಸಹಾಯವಾಣಿ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ.",
                "ಸಂದೇಶ ಕಳುಹಿಸಿದವರನ್ನು ಬ್ಲಾಕ್ ಮಾಡಿ.",
            ],
            "hi": [
                "संदेश का जवाब न दें और उसमें दिए लिंक या फोन नंबर का उपयोग न करें।",
                "आधिकारिक ऐप या कार्ड पर लिखे नंबर से पुष्टि करें।",
                "भेजने वाले को ब्लॉक करें और संचार साथी चक्षु पर रिपोर्ट करें।",
            ],
        },
    },
}

_QUICK_SUGGESTIONS: Dict[str, List[str]] = {
    "en": [
        "They are asking for my OTP",
        "I already shared my OTP",
        "I clicked the suspicious link",
        "I transferred money — what now?",
        "They are threatening me on a video call",
    ],
    "kn": [
        "ಅವರು ನನ್ನ OTP ಕೇಳುತ್ತಿದ್ದಾರೆ",
        "ನಾನು ಈಗಾಗಲೇ OTP ಹಂಚಿಕೊಂಡಿದ್ದೇನೆ",
        "ನಾನು ಅನುಮಾನಾಸ್ಪದ ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡಿದ್ದೇನೆ",
        "ನಾನು ಹಣ ವರ್ಗಾಯಿಸಿದ್ದೇನೆ — ಈಗ ಏನು ಮಾಡಬೇಕು?",
        "ವೀಡಿಯೊ ಕರೆಯಲ್ಲಿ ಬೆದರಿಸುತ್ತಿದ್ದಾರೆ",
    ],
    "hi": [
        "वे मेरा OTP मांग रहे हैं",
        "मैंने गलती से OTP बता दिया",
        "मैंने संदिग्ध लिंक पर क्लिक कर दिया",
        "मैंने पैसे भेज दिए हैं — अब क्या करूं?",
        "वे वीडियो कॉल पर धमकी दे रहे हैं",
    ],
}


def _detect_user_scenario(message: str, previous_scenario: str) -> str:
    """Classify the user's current situation into one of the 8 grounded safety workflows."""
    msg = message.lower()

    # Priority 1: Immediate financial loss
    if re.search(
        r"(already\s+(sent|paid|transferred)|transferred\s+money|lost\s+money|debited|money\s+is\s+gone|"
        r"paid\s+the\s+fee|sent\s+₹|sent\s+rs|"
        r"पैसे\s+(भेज|दे)\s+दिए|पैसा\s+कट|ಹಣ\s+(ಕಳುಹಿಸಿದ್ದೇನೆ|ವರ್ಗಾಯಿಸಿದ್ದೇನೆ|ಹೋಗಿದೆ))",
        msg,
    ):
        return "transferred_money"

    # Priority 2: Already shared OTP
    if re.search(
        r"(already\s+(shared|gave|told|entered|forwarded)\s+(the\s+)?(otp|code|it)|"
        r"shared\s+(my\s+)?otp|gave\s+(my\s+)?otp|told\s+(them\s+)?(the\s+)?otp|"
        r"गलती\s+से\s+otp|otp\s+बता\s+दिया|otp\s+दे\s+दिया|"
        r"otp\s+(ಹಂಚಿಕೊಂಡಿದ್ದೇನೆ|ಹೇಳಿದ್ದೇನೆ|ಕೊಟ್ಟಿದ್ದೇನೆ))",
        msg,
    ) or (previous_scenario == "otp_request" and re.search(r"(already\s+shared|i\s+shared|i\s+gave|told\s+them)", msg)):
        return "shared_otp"

    # Priority 3: Shared banking credentials / PIN / CVV
    if re.search(
        r"(shared\s+(my\s+)?(password|pin|upi\s*pin|cvv|card\s+details|bank\s+details)|"
        r"entered\s+(my\s+)?(pin|password|cvv|card)|"
        r"पिन\s+बता|पासवर्ड\s+दे\s+दिया|ಪಿನ್\s+ಹೇಳಿದ್ದೇನೆ|ಪಾಸ್‌ವರ್ಡ್\s+ಕೊಟ್ಟಿದ್ದೇನೆ)",
        msg,
    ):
        return "shared_credentials"

    # Priority 4: Installed suspicious / screen-sharing app
    if re.search(
        r"(installed|downloaded)\s+.*(app|apk|anydesk|teamviewer|quicksupport|rustdesk)|"
        r"(anydesk|teamviewer|quicksupport)\b|"
        r"ऐप\s+इंस्टॉल|ಆ್ಯಪ್\s+ಇನ್‌ಸ್ಟಾಲ್",
        msg,
    ):
        return "installed_app"

    # Priority 5: Currently receiving threatening / Digital Arrest calls
    if re.search(
        r"(threatening\s+call|on\s+a?\s*video\s+call|digital\s+arrest|police\s+calling|cbi\s+calling|"
        r"won't\s+let\s+me\s+hang\s+up|arrest\s+me|"
        r"वीडियो\s+कॉल\s+पर\s+धमकी|डिजिटल\s+अरेस्ट|"
        r"ವೀಡಿಯೊ\s+ಕರೆಯಲ್ಲಿ\s+ಬೆದರಿಕೆ|ಡಿಜಿಟಲ್\s+ಅರೆಸ್ಟ್)",
        msg,
    ):
        return "threatening_call"

    # Priority 6: Clicked suspicious link
    if re.search(
        r"(clicked\s+(on\s+)?(the\s+)?(link|url)|opened\s+(the\s+)?link|"
        r"लिंक\s+पर\s+क्लिक|ಲಿಂಕ್\s+ಕ್ಲಿಕ್)",
        msg,
    ):
        return "clicked_link"

    # Priority 7: Shared personal info (Aadhaar/PAN)
    if re.search(
        r"(shared\s+(my\s+)?(aadhaar|aadhar|pan|photo|id\s+card|personal\s+info)|"
        r"आधार\s+भेज|पैन\s+भेज|ಆಧಾರ್\s+ಕಳುಹಿಸಿದ್ದೇನೆ)",
        msg,
    ):
        return "shared_personal_info"

    # Priority 8: Asking for OTP right now
    if re.search(
        r"(asking\s+(for\s+)?(my\s+)?otp|asked\s+me\s+for\s+otp|want\s+(my\s+)?otp|"
        r"otp\s+मांग\s+रहे|ओटीपी\s+मांग|otp\s+ಕೇಳುತ್ತಿದ್ದಾರೆ)",
        msg,
    ):
        return "otp_request"

    # Default: received suspicious message / general question
    return "received_message"


def _load_analysis_context(db: Session, analysis_id: Optional[str]) -> Optional[dict]:
    if not analysis_id:
        return None
    record = db.get(AnalysisRecord, analysis_id)
    if not record:
        return None
    try:
        return json.loads(record.result_payload_json)
    except Exception:
        return None


def handle_assistant_chat(
    db: Session,
    user_message: str,
    language: LanguageCode = "en",
    session_id: Optional[str] = None,
    analysis_id: Optional[str] = None,
) -> AssistantChatResponse:
    """Process a conversational turn in Talk-to-ScamSense grounded in analysis context & safety workflows."""
    cleaned_msg = validate_text_input(user_message, max_length=3000)
    lang = validate_language_code(language)

    session: Optional[AssistantSession] = None
    if session_id:
        session = db.get(AssistantSession, session_id)

    if session is None:
        session = AssistantSession(
            session_id=session_id or str(uuid4()),
            analysis_id=analysis_id,
            preferred_language=lang,
            detected_scenario="received_message",
            messages_json="[]",
        )
        db.add(session)
    else:
        session.preferred_language = lang
        if analysis_id and not session.analysis_id:
            session.analysis_id = analysis_id

    history_raw: List[dict] = json.loads(session.messages_json or "[]")
    scenario = _detect_user_scenario(cleaned_msg, session.detected_scenario)
    session.detected_scenario = scenario

    linked_analysis = _load_analysis_context(db, session.analysis_id)

    # Check if the user pasted a suspicious message directly inside the chat (e.g. "I received a message saying...")
    inline_analysis_note = ""
    if scenario == "received_message" and len(cleaned_msg) >= 25:
        quick_eval = run_fraud_analysis(cleaned_msg, output_language=lang)
        detected_tactics = [m.localized_name for m in quick_eval.manipulation_strategies if m.detected]
        if quick_eval.risk_level != "LOW" or detected_tactics:
            tactics_str = ", ".join(detected_tactics[:3])
            if lang == "en":
                inline_analysis_note = (
                    f"This looks like {quick_eval.fraud_category_label} ({quick_eval.risk_level}). "
                    + (f"Detected tactics: {tactics_str}. " if tactics_str else "")
                )
            elif lang == "kn":
                inline_analysis_note = (
                    f"ಇದು {quick_eval.fraud_category_label} ({quick_eval.risk_level}) ಆಗಿರಬಹುದು. "
                    + (f"ಗುರುತಿಸಿದ ತಂತ್ರಗಳು: {tactics_str}. " if tactics_str else "")
                )
            else:
                inline_analysis_note = (
                    f"यह {quick_eval.fraud_category_label} ({quick_eval.risk_level}) जैसा दिखता है। "
                    + (f"पहचानी गई चालें: {tactics_str}. " if tactics_str else "")
                )
    elif linked_analysis and scenario == "received_message":
        cat_label = linked_analysis.get("localized_content", {}).get(lang, {}).get(
            "category_label", linked_analysis.get("fraud_category_label", "")
        )
        risk_lvl = linked_analysis.get("risk_level", "")
        if cat_label:
            if lang == "en":
                inline_analysis_note = f"Based on your analyzed message ({cat_label} — {risk_lvl}): "
            elif lang == "kn":
                inline_analysis_note = f"ನಿಮ್ಮ ವಿಶ್ಲೇಷಿಸಿದ ಸಂದೇಶದ ಆಧಾರದ ಮೇಲೆ ({cat_label} — {risk_lvl}): "
            else:
                inline_analysis_note = f"आपके विश्लेषित संदेश के आधार पर ({cat_label} — {risk_lvl}): "

    wf = _WORKFLOW_RESPONSES[scenario]
    is_emergency = bool(wf["emergency"])
    base_reply = wf["reply"][lang]  # type: ignore[index]
    steps = list(wf["steps"][lang])  # type: ignore[index]

    full_reply = f"{inline_analysis_note}{base_reply}".strip()
    voice_script = full_reply

    now = datetime.now(timezone.utc)
    history_raw.append(
        {"role": "user", "content": cleaned_msg, "timestamp": now.isoformat(), "workflow": scenario}
    )
    history_raw.append(
        {"role": "assistant", "content": full_reply, "timestamp": now.isoformat(), "workflow": scenario}
    )
    # Keep last 30 turns
    history_raw = history_raw[-30:]

    session.messages_json = json.dumps(history_raw, ensure_ascii=False)
    session.updated_at = now
    db.commit()

    history_models = [AssistantMessage.model_validate(item) for item in history_raw]

    return AssistantChatResponse(
        session_id=session.session_id,
        language=lang,  # type: ignore[arg-type]
        detected_scenario=scenario,
        is_emergency=is_emergency,
        reply=full_reply,
        voice_script=voice_script,
        immediate_steps=steps,
        quick_suggestions=_QUICK_SUGGESTIONS[lang],
        history=history_models,
    )


def reset_assistant_session(db: Session, session_id: str) -> bool:
    """Clear an active assistant conversation session."""
    session = db.get(AssistantSession, session_id)
    if not session:
        return False
    db.delete(session)
    db.commit()
    return True

