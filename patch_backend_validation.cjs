const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

content = content.replace(/if \(newStatus === OrderStatus\.CANCELLED\) \{[\s\S]*?throw new Error\("Only customers can cancel orders"\);[\s\S]*?\}/g, `if (newStatus === OrderStatus.CANCELLED) {
      if (order.paymentProofUrl && user.role === UserRole.CUSTOMER) throw new Error("Cannot cancel after payment proof is uploaded");
    }`);

content = content.replace(/if \(newStatus === OrderStatus\.ORDER_ACCEPTED\) \{\s*if \(user\.role === UserRole\.DBA && !order\.paymentProofUrl\) \{\s*throw new Error\("Payment proof required before accepting"\);\s*\}\s*\}/g, ``);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched order.service.ts validation checks");
