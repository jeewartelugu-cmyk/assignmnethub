const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const regex = /if \(newStatus === OrderStatus\.CANCELLED\) \{[\s\S]*?Cannot cancel after payment proof is uploaded"\);\s*\}/;

const replace = `
    if (newStatus === OrderStatus.CANCELLED) {
      if (order.paymentProofUrl && user.role === UserRole.CUSTOMER) {
         throw new Error("Cannot cancel after payment proof is uploaded");
      }
    }
`;

content = content.replace(regex, replace.trim());
fs.writeFileSync('backend/src/services/order.service.ts', content);
