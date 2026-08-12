const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const regex = /if \(roleUpper === UserRole\.DBA\) \{\s*if \(user\.adminId === 'HEAD01' \|\| \!user\.collegeId\) \{\s*return orders;\s*\}\s*return orders\.filter\(o => isSameCollege\(o\.collegeId, user\.collegeId, colleges\)\);\s*\}/;

const replacement = `if (roleUpper === UserRole.DBA) {
      if (user.adminId === 'HEAD01' || !user.collegeId) {
        return orders;
      }
      return orders.filter(o => isSameCollege(o.collegeId, user.collegeId, colleges) && !o.currentOwnerId && !o.writerId);
    }`;

if (content.match(regex)) {
  content = content.replace(regex, replacement);
  fs.writeFileSync('backend/src/services/order.service.ts', content);
  console.log("Patched getOrders for DBA to hide accepted orders");
} else {
  console.log("Regex not found");
}
