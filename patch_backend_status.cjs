const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const regex = /const allowedNext = STATUS_PROGRESSION\[order\.status\];\s*if \(\!allowedNext\.includes\(newStatus\)\) \{\s*throw new Error\(`Invalid status transition from \$\{order\.status\} to \$\{newStatus\}`\);\s*\}/;

const replacement = `
    const flow = [
      OrderStatus.DRAFT, OrderStatus.PENDING, OrderStatus.PENDING_PAYMENT, 
      OrderStatus.ORDER_ACCEPTED, OrderStatus.WRITER_ASSIGNED, OrderStatus.IN_PROGRESS, 
      OrderStatus.COMPLETED, OrderStatus.DELIVERED
    ];
    const currentIndex = flow.indexOf(order.status);
    const targetIndex = flow.indexOf(newStatus);
    if (newStatus !== OrderStatus.CANCELLED && newStatus !== OrderStatus.REJECTED) {
      if (currentIndex !== -1 && targetIndex !== -1 && targetIndex < currentIndex) {
        throw new Error(\`Invalid status transition from \${order.status} to \${newStatus} (No rollbacks)\`);
      }
    }
`;

if (content.match(regex)) {
  content = content.replace(regex, replacement.trim());
  fs.writeFileSync('backend/src/services/order.service.ts', content);
  console.log("Patched order.service.ts transition check");
} else {
  console.log("Could not match the regex for transition check");
}
