import fs from "node:fs";
const p = "src/app/specialists/page.tsx";
let s = fs.readFileSync(p, "utf8");
s = s.replace(
  /const workSlots: \[WorkSlotItem, WorkSlotItem, WorkSlotItem, WorkSlotItem\] = \[[\s\S]*?\];/,
  `const workSlots: [WorkSlotItem, WorkSlotItem, WorkSlotItem, WorkSlotItem] = [1, 2, 3, 4].map((slot) => ({
      url: \`/works/\${item.id}/\${slot}.jpg\`,
    })) as [WorkSlotItem, WorkSlotItem, WorkSlotItem, WorkSlotItem];`
);
fs.writeFileSync(p, s, "utf8");
console.log("Hazirdir. Profil sekillerine toxunulmadi.");
