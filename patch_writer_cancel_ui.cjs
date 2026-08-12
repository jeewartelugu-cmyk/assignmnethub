const fs = require('fs');
let content = fs.readFileSync('frontend/src/features/dba/AdminDashboard.tsx', 'utf8');

const regex = /<button\s*onClick=\{\(\) => \{\s*const reason = prompt\("Enter a reason for rejection \(mandatory\):"\);\s*if \(reason && reason\.trim\(\)\.length > 0\) \{\s*rejectOrder\(o\.id, reason\.trim\(\)\);\s*\} else if \(reason !== null\) \{\s*alert\("Reason is mandatory\."\);\s*\}\s*\}\}\s*className="bg-red-50 text-red-600 px-3 py-1 rounded-lg text-\[10px\] font-bold uppercase hover:bg-red-100"\s*>\s*Reject\s*<\/button>/g;

const replacement = `<button 
                                      onClick={() => {
                                        const reason = prompt("Enter a reason for cancellation (mandatory):");
                                        if (reason && reason.trim().length > 0) {
                                          updateOrderStatus(o.id, OrderStatus.CANCELLED, { remarks: reason.trim() } as any);
                                        } else if (reason !== null) {
                                          alert("Reason is mandatory.");
                                        }
                                      }}
                                      className="bg-red-50 text-red-600 px-3 py-1 rounded-lg text-[10px] font-bold uppercase hover:bg-red-100"
                                    >
                                      Cancel Order
                                    </button>`;

if (content.match(regex)) {
  content = content.replace(regex, replacement);
  fs.writeFileSync('frontend/src/features/dba/AdminDashboard.tsx', content);
  console.log("Patched AdminDashboard.tsx to replace Reject with Cancel Order");
} else {
  console.log("Failed to match Regex");
}
