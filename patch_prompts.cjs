const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

content = content.replace(
  /const reason = prompt\("Enter a reason for cancellation \(mandatory\):"\);\s*if \(reason && reason\.trim\(\)\.length > 0\) \{\s*updateOrderStatus\(o\.id, newStatus, \{ remarks: reason\.trim\(\) \} as any\);\s*\} else if \(reason !== null\) \{\s*alert\("Cancellation reason is mandatory\."\);\s*\}/g,
  `setReasonModal({ orderId: o.id, action: 'CANCEL' });`
);

content = content.replace(
  /const reason = prompt\("Enter a reason for cancellation \(mandatory\):"\);\s*if \(reason && reason\.trim\(\)\.length > 0\) \{\s*updateOrderStatus\(o\.id, OrderStatus\.CANCELLED, \{ remarks: reason\.trim\(\) \} as any\);\s*\} else if \(reason !== null\) \{\s*alert\("Reason is mandatory\."\);\s*\}/g,
  `setReasonModal({ orderId: o.id, action: 'CANCEL' });`
);

content = content.replace(
  /const reason = prompt\("Enter a reason for rejection \(mandatory\):"\);\s*if \(reason && reason\.trim\(\)\.length > 0\) \{\s*rejectOrder\(o\.id, reason\.trim\(\)\);\s*\} else if \(reason !== null\) \{\s*alert\("Reason is mandatory\."\);\s*\}/g,
  `setReasonModal({ orderId: o.id, action: 'REJECT' });`
);

content = content.replace(
  /const reason = prompt\("Enter reason for leaving this order \(mandatory\):"\);\s*if \(reason && reason\.trim\(\)\.length > 0\) \{\s*rejectOrder\(o\.id, reason\.trim\(\)\);\s*\} else if \(reason !== null\) \{\s*alert\("Reason is mandatory\."\);\s*\}/g,
  `setReasonModal({ orderId: o.id, action: 'LEAVE' });`
);

fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
console.log("Patched prompts to use modal");
