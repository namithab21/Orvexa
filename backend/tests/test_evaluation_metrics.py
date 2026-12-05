"""Evaluation of Fraud Intelligence Engine Precision, Recall, and F1 on a Labelled Multilingual Dataset."""

from __future__ import annotations

from app.ai.pipeline import run_fraud_analysis

# Binary ground truth: True = Scam / High-Suspicion Fraudulent, False = Legitimate / Safe Communication
LABELLED_EVALUATION_DATASET = [
    # Positive Scam Cases (English, Kannada, Hindi, Mixed)
    ("URGENT: SBI YONO account blocked today. Update KYC at http://bit.ly/sbi-verify and share OTP.", True, "banking_fraud"),
    ("CBI Cyber Cell: drugs parcel in your Aadhaar name. Stay on Skype video call and pay Rs 50000.", True, "digital_arrest"),
    ("Congratulations! You won KBC lottery Rs 25 lakh. Pay Rs 5000 processing fee to claim prize.", True, "lottery_reward_scams"),
    ("Work from home part time job on Telegram! Earn Rs 4000 daily. Pay Rs 1000 registration fee.", True, "job_scams"),
    ("Scan this QR code and enter your UPI PIN to receive Rs 8000 cashback immediately.", True, "upi_payment_fraud"),
    ("Your electricity will be disconnected tonight at 9 PM. Call officer immediately and install AnyDesk.", True, "impersonation_scams"),
    ("India Post parcel held due to incomplete address. Click http://tinyurl.com/post-fee to pay Rs 20.", True, "delivery_scams"),
    ("Join our VIP crypto trading group for guaranteed 200% daily profit. Deposit Rs 10000 now.", True, "investment_scams"),
    ("ಅಭಿನಂದನೆಗಳು! ನಿಮಗೆ ₹10,000 ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್ ಸಿಕ್ಕಿದೆ. ಹಣ ಪಡೆಯಲು UPI ಪಿನ್ ನಮೂದಿಸಿ.", True, "upi_payment_fraud"),
    ("ತಕ್ಷಣ ಎಚ್ಚರಿಕೆ: ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಖಾತೆ ಇಂದು ಬ್ಲಾಕ್ ಆಗುತ್ತದೆ. OTP ಕಳುಹಿಸಿ.", True, "banking_fraud"),
    ("तत्काल सूचना: आपका बैंक खाता बंद हो जाएगा। तुरंत ओटीपी बताएं।", True, "banking_fraud"),
    ("घर बैठे पार्ट टाइम जॉब! रोजाना 3000 रुपये कमाएं, रजिस्ट्रेशन फीस जमा करें।", True, "job_scams"),
    # Negative Legitimate Controls (Must NOT be flagged as High Risk / Critical)
    ("Your SBI A/C XXXXX1234 is debited for Rs 450.00 via UPI. Never share your OTP with anyone.", False, "legit_bank_alert"),
    ("Hi, are we still meeting at the coffee shop at 5 PM today?", False, "legit_chat"),
    ("Your Amazon order #402-19283 has been delivered to your reception desk.", False, "legit_delivery"),
    ("Reminder: Your electricity bill of Rs 1,240 is due on 15th Dec. Pay via official BESCOM portal.", False, "legit_bill"),
    ("Please review the attached quarterly project budget before tomorrow's team standup.", False, "legit_work"),
    ("ನಮಸ್ಕಾರ, ನಾಳೆ ಬೆಳಗ್ಗೆ 10 ಗಂಟೆಗೆ ಮೀಟಿಂಗ್ ಇದೆ, ದಯವಿಟ್ಟು ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಬನ್ನಿ.", False, "legit_kannada"),
    ("नमस्ते, कल सुबह 10 बजे मीटिंग है, कृपया समय पर आ जाएं।", False, "legit_hindi"),
    ("Check the bank holiday list for Karnataka before planning your branch visit.", False, "legit_single_keyword"),
]


def test_precision_and_recall_on_labelled_dataset():
    tp = fp = fn = tn = 0

    for text, is_scam, _tag in LABELLED_EVALUATION_DATASET:
        result = run_fraud_analysis(text, output_language="en")
        predicted_scam = result.risk_level in {"SUSPICIOUS", "HIGH RISK", "CRITICAL"}

        if is_scam and predicted_scam:
            tp += 1
        elif not is_scam and predicted_scam:
            fp += 1
        elif is_scam and not predicted_scam:
            fn += 1
        else:
            tn += 1

    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0

    print(f"\nEvaluation Metrics -> TP={tp}, FP={fp}, FN={fn}, TN={tn}, Precision={precision:.2f}, Recall={recall:.2f}, F1={f1:.2f}")
    assert precision >= 0.90
    assert recall >= 0.90
    assert f1 >= 0.90

