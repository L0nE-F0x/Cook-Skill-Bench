const fs = require('fs');
let p = fs.readFileSync('src/views/Progress.tsx', 'utf8');

if (!p.includes('exportBackup')) {
  p = p.replace(
    /const \{([^}]+)\} = useSkillStore\(\);/,
    (m, inner) => {
      if (inner.includes('exportBackup')) return m;
      return `const {${inner}, exportBackup, importBackup } = useSkillStore();`;
    }
  );
}

if (!p.includes('Export Full Backup')) {
  // After CSV export button section
  const block = `
            <button
              onClick={async () => {
                const backup = await exportBackup();
                const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = \`cook-skill-bench-backup-\${new Date().toISOString().slice(0,10)}.json\`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-kitchen-sage text-cream hover:bg-kitchen-sage/95 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export Full Backup (JSON)</span>
            </button>

            <label className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown/5 rounded-xl text-xs font-bold transition-all cursor-pointer">
              <span>Import Backup (JSON)</span>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const data = JSON.parse(text);
                    if (!window.confirm('Import will replace local techniques, sessions, recipes, and schedules. Continue?')) return;
                    await importBackup(data);
                    alert('Backup imported successfully.');
                  } catch (err) {
                    console.error(err);
                    alert('Import failed. Check the file format.');
                  }
                  e.target.value = '';
                }}
              />
            </label>
`;
  if (p.includes('Export History CSV')) {
    // insert after CSV button's closing
    const idx = p.indexOf('Export History CSV');
    const afterBtn = p.indexOf('</button>', idx);
    p = p.slice(0, afterBtn + 9) + '\n' + block + p.slice(afterBtn + 9);
    console.log('import/export UI added');
  } else {
    console.log('CSV button not found');
  }
}

fs.writeFileSync('src/views/Progress.tsx', p);
console.log('exportBackup in progress', p.includes('exportBackup'));
