import { type Meeting } from '../services/api';
import { CheckCircle, AlertTriangle, User, Calendar, Download, FileText } from 'lucide-react';
import styles from './ActionItemTable.module.css';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function ActionItemTable({ meeting }: { meeting: Meeting }) {
  // Combine decisions and action items into a single view for the table
  const combinedItems = [
    ...meeting.decisions.map(d => ({ ...d, type: 'decision' as const, assignee: null, deadline: null })),
    ...meeting.action_items.map(a => ({ ...a, type: 'action_item' as const }))
  ];

  const exportToCSV = () => {
    const headers = ['Type', 'Description', 'Assignee', 'Deadline'];
    const rows = combinedItems.map(item => [
      item.type === 'decision' ? 'Decision' : 'Action Item',
      item.description,
      item.assignee || 'Unassigned',
      item.deadline || 'N/A'
    ]);
    
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `meeting_actions_${meeting.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    const doc = new jsPDF() as any;
    doc.text(`Meeting Intelligence Hub - Actions: ${meeting.filename}`, 14, 15);
    
    const tableColumn = ["Type", "Description", "Assignee", "Deadline"];
    const tableRows = combinedItems.map(item => [
      item.type === 'decision' ? 'Decision' : 'Action Item',
      item.description,
      item.assignee || 'Unassigned',
      item.deadline || 'N/A'
    ]);

    doc.autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 20,
        theme: 'grid',
        headStyles: { fillColor: [79, 70, 229] }
    });
    
    doc.save(`meeting_actions_${meeting.id}.pdf`);
  };

  return (
    <div className={`glass-panel ${styles.container}`}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Type</th>
            <th>Description</th>
            <th>Assignee</th>
            <th>Deadline</th>
          </tr>
        </thead>
        <tbody>
          {combinedItems.map((item) => (
            <tr key={`${item.type}-${item.id}`} className={styles.row}>
              <td>
                <span className={`${styles.badge} ${item.type === 'decision' ? styles.badgeDecision : styles.badgeAction}`}>
                  {item.type === 'decision' ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                  {item.type === 'decision' ? 'Decision' : 'Action Item'}
                </span>
              </td>
              <td className={styles.description}>{item.description}</td>
              <td>
                {item.assignee ? (
                  <div className={styles.assignee}>
                    <div className={styles.avatar}><User size={12} /></div>
                    {item.assignee}
                  </div>
                ) : (
                  <span className={styles.unassigned}>Unassigned</span>
                )}
              </td>
              <td>
                {item.deadline ? (
                  <div className={styles.deadline}>
                    <Calendar size={12} />
                    {item.deadline}
                  </div>
                ) : (
                  <span className={styles.noDeadline}>-</span>
                )}
              </td>
            </tr>
          ))}
          {combinedItems.length === 0 && (
            <tr>
              <td colSpan={4} className={styles.emptyState}>No actions extracted.</td>
            </tr>
          )}
        </tbody>
      </table>

      <div className={styles.exportActions}>
        <button onClick={exportToCSV} className={styles.exportBtn}>
            <Download size={14} /> Export CSV
        </button>
        <button onClick={exportToPDF} className={styles.exportBtn}>
            <FileText size={14} /> Export PDF
        </button>
      </div>
    </div>
  );
}
