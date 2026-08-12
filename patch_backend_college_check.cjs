const fs = require('fs');
let content = fs.readFileSync('backend/src/services/order.service.ts', 'utf8');

const isSameCollegeSnippet = `
const isSameCollege = (c1?: string, c2?: string) => {
    if (!c1 || !c2) return false;
    const s1 = String(c1).trim().toLowerCase();
    const s2 = String(c2).trim().toLowerCase();
    if (s1 === s2) return true;
    if ((s1 === '1' && s2 === 'srmap') || (s1 === 'srmap' && s2 === '1')) return true;
    return false;
};
`;

if (!content.includes('isSameCollege')) {
  content = content.replace('export class OrderService', isSameCollegeSnippet + '\nexport class OrderService');
}

// updateStatus
content = content.replace(
  /if \(user\.role === UserRole\.DBA\) \{\s*if \(order\.collegeId !== user\.collegeId\) \{\s*throw new Error\("DBA can only modify orders belonging to their own college"\);\s*\}/g,
  `if (user.role === UserRole.DBA) {
      if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId)) {
        throw new Error("DBA can only modify orders belonging to their own college");
      }`
);
content = content.replace(
  /if \(user\.role === UserRole\.WRITER\) \{\s*if \(order\.collegeId !== user\.collegeId\) \{\s*throw new Error\("Unauthorized for cross-college order"\);\s*\}/g,
  `if (user.role === UserRole.WRITER) {
      if (!isSameCollege(order.collegeId, user.collegeId)) {
        throw new Error("Unauthorized for cross-college order");
      }`
);

// updateOrder
content = content.replace(
  /if \(user\.role === UserRole\.DBA\) \{\s*if \(order\.collegeId !== user\.collegeId\) \{\s*throw new Error\("DBA can only modify orders belonging to their own college"\);\s*\}/g,
  `if (user.role === UserRole.DBA) {
      if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId)) {
        throw new Error("DBA can only modify orders belonging to their own college");
      }`
);

// deleteOrder
content = content.replace(
  /if \(user\.collegeId && order\.collegeId !== user\.collegeId\)/g,
  `if ((user as any).adminId !== 'HEAD01' && user.collegeId && !isSameCollege(order.collegeId, user.collegeId))`
);

fs.writeFileSync('backend/src/services/order.service.ts', content);
console.log("Patched order.service.ts auth checks");
