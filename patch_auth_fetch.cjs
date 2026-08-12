const fs = require('fs');
let content = fs.readFileSync('frontend/src/app/App.tsx', 'utf8');

const fetchReplacer = `
  const authFetch = async (url: string, options: any = {}) => {
    const token = localStorage.getItem('token');
    const headers: any = { ...options.headers };
    if (token) headers['Authorization'] = \`Bearer \${token}\`;
    const uId = currentUser?._id || currentUser?.id;
    if (uId) headers['x-user-id'] = uId;
    if (currentUser?.email) headers['x-user-email'] = currentUser.email;
    if (currentUser?.role) headers['x-user-role'] = currentUser.role;
    return fetch(url, { ...options, headers, credentials: 'include' });
  };
`;

content = content.replace('const updateOrderStatus =', fetchReplacer.trim() + '\n\n  const updateOrderStatus =');

const fnsToUpdate = [
  'updateOrderStatus',
  'acceptOrder',
  'rejectOrder',
  'completeOrder',
  'onApproveApp',
  'onRejectApp',
  'handleDeleteOrder'
];

fnsToUpdate.forEach(fn => {
  const regex = new RegExp(`const ${fn} =.*?catch`, 's');
  content = content.replace(regex, match => match.replace(/await fetch\(/g, 'await authFetch('));
});

fs.writeFileSync('frontend/src/app/App.tsx', content);
