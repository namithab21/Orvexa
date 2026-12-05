import { jsPDF } from 'jspdf';
import type { FraudAnalysisResponse } from '../types/api';

export function exportAnalysisToPdf(analysis: FraudAnalysisResponse): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const addLine = (text: string, fontSize = 10, bold = false, gap = 14) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      doc.text(String(line), margin, y);
      y += gap;
    }
  };

  addLine('ScamSense AI — Fraud & Manipulation Analysis Report', 16, true, 22);
  addLine(`Generated: ${new Date(analysis.created_at).toLocaleString()} | ID: ${analysis.analysis_id}`, 9, false, 16);
  y += 6;

  addLine(`Risk Level: ${analysis.risk_level} (${analysis.risk_score}/100)`, 12, true, 18);
  addLine(`Classification: ${analysis.fraud_category_label} [${analysis.classification_status}]`, 11, true, 16);
  addLine(`Detected Language: ${analysis.detected_language.primary_name}`, 10, false, 16);
  y += 6;

  addLine('Why This Message Is Suspicious:', 12, true, 16);
  addLine(analysis.localized_content.en?.explanation || analysis.explanation, 10, false, 14);
  y += 6;

  const detectedTactics = analysis.manipulation_strategies.filter((t) => t.detected);
  addLine(`Detected Psychological Manipulation Tactics (${detectedTactics.length}):`, 12, true, 16);
  if (detectedTactics.length === 0) {
    addLine('None detected.', 10, false, 14);
  } else {
    for (const tactic of detectedTactics) {
      addLine(`• ${tactic.name}: ${tactic.explanation}`, 10, true, 14);
      if (tactic.evidence.length > 0) {
        addLine(`  Evidence: ${tactic.evidence.join(' | ')}`, 9, false, 13);
      }
    }
  }
  y += 6;

  addLine('Immediate Recommended Actions:', 12, true, 16);
  const enActions = analysis.localized_content.en?.immediate_actions ?? analysis.immediate_actions;
  for (const act of enActions) {
    addLine(`- ${act}`, 10, false, 14);
  }
  y += 6;

  addLine('Official Reporting Guidance:', 12, true, 16);
  addLine(analysis.localized_content.en?.reporting_guidance || analysis.reporting_guidance, 10, false, 14);
  y += 8;

  addLine('Limitations & Verification Notice:', 11, true, 15);
  for (const lim of analysis.confidence_and_limitations.limitations) {
    addLine(`* ${lim}`, 9, false, 13);
  }

  doc.save(`scamsense-report-${analysis.analysis_id.slice(0, 8)}.pdf`);
}

