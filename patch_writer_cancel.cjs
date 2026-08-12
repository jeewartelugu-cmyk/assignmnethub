const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

content = content.replace(
  /if \(order\.currentOwnerId !== user\.id\) \{\s*throw new Error\("You do not own this order"\);\s*\}/g,
  `if (newStatus !== OrderStatus.CANCELLED && order.currentOwnerId !== user.id) {
        throw new Error("You do not own this order");
      }`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched writer cancel ownership check");
