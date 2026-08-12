const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

// Remove the Subject <th>
content = content.replace('<th className="px-6 py-5">Subject</th>', '');

// Remove the Subject <td>
const subjectTdRegex = /<td className="px-6 py-5">\s*<p className="text-xs font-bold text-slate-900 truncate max-w-\[120px\]">\{o\.subject\}<\/p>\s*<\/td>/;
content = content.replace(subjectTdRegex, '');

// Adjust PDF/CSV export code which exports Subject as well
const tableDataRegex = /o\.assignmentType,\s*o\.subject,\s*`Rs\. \$\{o\.amount\}`/;
content = content.replace(tableDataRegex, 'o.assignmentType,\n      `Rs. ${o.amount}`');

const headRegex = /\[\['ID', 'Date', 'Customer', 'Phone', 'College', 'Service', 'Subject', 'Amount', 'Status'\]\]/;
content = content.replace(headRegex, "[['ID', 'Date', 'Customer', 'Phone', 'College', 'Service', 'Amount', 'Status']]");

fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
