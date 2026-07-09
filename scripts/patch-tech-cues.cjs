const fs = require('fs');
let t = fs.readFileSync('src/views/Techniques.tsx', 'utf8');
if (!t.includes('cues={selectedNode.cues}')) {
  t = t.replace(
    'instructions={selectedNode.instructions}',
    'instructions={selectedNode.instructions}\n                        cues={selectedNode.cues}'
  );
}
if (!t.includes('cues={activeVideoTech.cues}')) {
  t = t.replace(
    'video={activeVideoTech.video}',
    'video={activeVideoTech.video}\n                    cues={activeVideoTech.cues}'
  );
}
// Enrichment panel in detail drawer
if (!t.includes('failureModes') && t.includes('selectedNode.description')) {
  t = t.replace(
    '{selectedNode.description}',
    `{selectedNode.description}
                    {(selectedNode.equipment?.length || selectedNode.failureModes?.length || selectedNode.safetyNotes?.length) ? (
                      <div className="mt-3 space-y-2 text-[11px] text-kitchen-brown/75">
                        {selectedNode.equipment && selectedNode.equipment.length > 0 && (
                          <div>
                            <span className="font-black uppercase text-[9px] text-kitchen-brown/40 tracking-wider">Equipment</span>
                            <p>{selectedNode.equipment.join(' · ')}</p>
                          </div>
                        )}
                        {selectedNode.failureModes && selectedNode.failureModes.length > 0 && (
                          <div>
                            <span className="font-black uppercase text-[9px] text-kitchen-brown/40 tracking-wider">Common failures</span>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {selectedNode.failureModes.map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                          </div>
                        )}
                        {selectedNode.safetyNotes && selectedNode.safetyNotes.length > 0 && (
                          <div>
                            <span className="font-black uppercase text-[9px] text-kitchen-terracotta tracking-wider">Safety</span>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {selectedNode.safetyNotes.map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : null}`
  );
}
fs.writeFileSync('src/views/Techniques.tsx', t);
console.log('selected cues', t.includes('cues={selectedNode.cues}'));
console.log('video cues', t.includes('cues={activeVideoTech.cues}'));
console.log('failures', t.includes('failureModes'));
