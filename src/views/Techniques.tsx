import React, { useState, useMemo, useEffect } from 'react';
import { ChefHat, GitFork, List, Plus, Search, X, Check, Info, Film } from 'lucide-react';
import { useSkillStore } from '../store/useSkillStore';
import { TechniqueCard } from '../components/TechniqueCard';
import { CinematicPlayer } from '../components/CinematicPlayer';
import type { Technique } from '../types';

export const Techniques: React.FC = () => {
  const { techniques, recipes, addTechnique, isLoading } = useSkillStore();
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCuisine, setSelectedCuisine] = useState<string>('All Cuisines');
  
  // Custom technique dialog state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Prep');
  const [newPrereqs, setNewPrereqs] = useState<string[]>([]);
  const [newDescription, setNewDescription] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newFocusPoints, setNewFocusPoints] = useState('');
  
  // Selected node for detail drawer in graph view
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  // Hovered node to highlight paths
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Toggle for photo vs. cinematic loop video guides
  const [showMotion, setShowMotion] = useState(false);

  // Active video tutorial modal state
  const [activeVideoTech, setActiveVideoTech] = useState<Technique | null>(null);

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return techniques.find(t => t.id === selectedNodeId) || null;
  }, [selectedNodeId, techniques]);

  // Reset toggle when another node is selected
  useEffect(() => {
    setShowMotion(false);
  }, [selectedNodeId]);

  // Categories list
  const categories = useMemo(() => {
    const cats = new Set(techniques.map(t => t.category));
    return ['All', ...Array.from(cats)];
  }, [techniques]);

  // Cuisines list
  const cuisines = useMemo(() => {
    const list = new Set(techniques.map(t => t.cuisine).filter(Boolean));
    return ['All Cuisines', ...Array.from(list)];
  }, [techniques]);

  const linkedRecipes = useMemo(() => {
    if (!selectedNode) return [];
    return recipes.filter(r => r.techniqueId === selectedNode.id);
  }, [recipes, selectedNode]);

  // Handle technique submission
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const instructionsArray = newInstructions.split('\n').map(s => s.trim()).filter(Boolean);
    const focusPointsArray = newFocusPoints.split('\n').map(s => s.trim()).filter(Boolean);

    await addTechnique(
      newName.trim(), 
      newCategory, 
      newPrereqs, 
      newDescription.trim() || undefined, 
      instructionsArray, 
      focusPointsArray
    );
    
    setNewName('');
    setNewCategory('Prep');
    setNewPrereqs([]);
    setNewDescription('');
    setNewInstructions('');
    setNewFocusPoints('');
    setIsAddOpen(false);
  };

  const handlePrereqToggle = (id: string) => {
    setNewPrereqs(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  // Filtered techniques list for list view
  const filteredTechniques = useMemo(() => {
    return techniques.filter((t) => {
      const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            t.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
      const matchesCuisine = selectedCuisine === 'All Cuisines' || t.cuisine === selectedCuisine;
      return matchesSearch && matchesCat && matchesCuisine;
    });
  }, [techniques, searchQuery, selectedCategory, selectedCuisine]);

  // Graph Layout Calculator (Layered arrangement)
  const graphLayout = useMemo(() => {
    if (filteredTechniques.length === 0) return { nodes: [], edges: [], width: 800, height: 600 };

    // 1. Calculate layers iteratively based on prerequisites
    const layers: { [id: string]: number } = {};
    const visited = new Set<string>();

    const getLayer = (id: string): number => {
      if (id in layers) return layers[id];
      if (visited.has(id)) return 0; // Prevent infinite cycle
      visited.add(id);

      const tech = filteredTechniques.find(t => t.id === id);
      if (!tech || tech.prerequisites.length === 0) {
        layers[id] = 0;
        return 0;
      }

      const parentLayers = tech.prerequisites
        .filter(pId => filteredTechniques.some(ft => ft.id === pId))
        .map(pId => getLayer(pId));
      const maxParentLayer = parentLayers.length > 0 ? Math.max(...parentLayers) : -1;
      layers[id] = maxParentLayer + 1;
      return layers[id];
    };

    // Calculate layer for each technique
    filteredTechniques.forEach(t => getLayer(t.id));

    // 2. Group nodes by layer
    const nodesByLayer: { [layer: number]: Technique[] } = {};
    filteredTechniques.forEach(t => {
      const l = layers[t.id] || 0;
      if (!nodesByLayer[l]) nodesByLayer[l] = [];
      nodesByLayer[l].push(t);
    });

    const maxLayer = Math.max(...Object.values(layers), 0);
    const canvasWidth = Math.max(800, (maxLayer + 1) * 260 + 100);
    
    // Find the layer with the most nodes to estimate canvas height
    let maxNodesInLayer = 0;
    Object.values(nodesByLayer).forEach(list => {
      if (list.length > maxNodesInLayer) maxNodesInLayer = list.length;
    });
    const canvasHeight = Math.max(500, maxNodesInLayer * 110 + 80);

    // 3. Assign X and Y coordinates
    const nodeCoords: { [id: string]: { x: number; y: number } } = {};
    
    Object.keys(nodesByLayer).forEach(lStr => {
      const layer = parseInt(lStr);
      const list = nodesByLayer[layer];
      const count = list.length;
      
      const x = 120 + layer * 260;
      list.forEach((tech, index) => {
        // Center the layer vertically on the canvas
        const gap = canvasHeight / (count + 1);
        const y = gap * (index + 1);
        nodeCoords[tech.id] = { x, y };
      });
    });

    // 4. Generate edges
    const edges: Array<{
      id: string;
      from: { x: number; y: number; id: string };
      to: { x: number; y: number; id: string };
    }> = [];

    filteredTechniques.forEach(tech => {
      tech.prerequisites.forEach(pId => {
        const fromCoord = nodeCoords[pId];
        const toCoord = nodeCoords[tech.id];
        if (fromCoord && toCoord) {
          edges.push({
            id: `${pId}->${tech.id}`,
            from: { ...fromCoord, id: pId },
            to: { ...toCoord, id: tech.id },
          });
        }
      });
    });

    // Format nodes list for output
    const nodes = filteredTechniques.map(tech => ({
      technique: tech,
      x: nodeCoords[tech.id]?.x || 100,
      y: nodeCoords[tech.id]?.y || 100,
      layer: layers[tech.id] || 0,
    }));

    return { nodes, edges, width: canvasWidth, height: canvasHeight };
  }, [filteredTechniques]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-kitchen-terracotta"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header View Options */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-kitchen-brown">Culinary Techniques</h2>
          <p className="text-xs text-kitchen-brown/60">
            Map out prerequisites and master fundamental steps.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* View Toggles */}
          <div className="bg-kitchen-brown/5 p-1 rounded-xl flex items-center border border-kitchen-brown/10 shadow-inner">
            <button
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'graph' 
                  ? 'bg-cream text-kitchen-brown shadow-sm' 
                  : 'text-kitchen-brown/60 hover:text-kitchen-brown'
              }`}
            >
              <GitFork className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Graph View</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'list' 
                  ? 'bg-cream text-kitchen-brown shadow-sm' 
                  : 'text-kitchen-brown/60 hover:text-kitchen-brown'
              }`}
            >
              <List className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">List View</span>
            </button>
          </div>

          {/* Add Custom Button */}
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-kitchen-terracotta text-cream text-xs font-bold rounded-xl shadow hover:bg-kitchen-terracotta/90 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>Add Technique</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar for List mode */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4.5 h-4.5 text-kitchen-brown/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search techniques or categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-cream/50 border border-kitchen-brown/10 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/40 shadow-sm"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-kitchen-brown text-cream border-kitchen-brown shadow-sm'
                  : 'bg-cream/40 text-kitchen-brown/60 border-kitchen-brown/10 hover:bg-cream/70 hover:text-kitchen-brown'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Culinary Passport Tabs */}
      <div className="bg-cream/20 border border-kitchen-brown/10 p-3.5 rounded-2xl shadow-inner">
        <span className="text-[9px] uppercase font-black tracking-widest text-kitchen-brown/40 block mb-2">
          Culinary Passport (Region Filter)
        </span>
        <div className="flex gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          {cuisines.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCuisine(c)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                selectedCuisine === c
                  ? 'bg-kitchen-terracotta text-cream border-kitchen-terracotta shadow-sm'
                  : 'bg-cream/35 text-kitchen-brown/65 border-kitchen-brown/10 hover:bg-cream/70 hover:text-kitchen-brown'
              }`}
            >
              {c === 'All Cuisines' ? '🌎 All Regions' : `${c === 'French' ? '🇫🇷 French' : c === 'Japanese' ? '🇯🇵 Japanese' : c === 'Italian' ? '🇮🇹 Italian' : c === 'Korean' ? '🇰🇷 Korean' : '🍳 ' + c}`}
            </button>
          ))}
        </div>
      </div>

      {/* View Display */}
      {viewMode === 'list' ? (
        // LIST VIEW
        filteredTechniques.length === 0 ? (
          <div className="bg-cream/30 border-2 border-dashed border-kitchen-brown/10 p-12 rounded-2xl text-center">
            <Search className="w-8 h-8 text-kitchen-brown/25 mx-auto mb-2" />
            <p className="text-xs text-kitchen-brown/60 font-bold">No techniques found</p>
            <p className="text-[10px] text-kitchen-brown/40 mt-1">Try relaxing your search terms or filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTechniques.map((tech) => (
              <TechniqueCard 
                key={tech.id} 
                technique={tech} 
                onWatchVideo={(t) => setActiveVideoTech(t)}
              />
            ))}
          </div>
        )
      ) : (
        // GRAPH VIEW (SVG canvas wrapper)
        <div className="relative border border-kitchen-brown/10 bg-cream/40 rounded-3xl overflow-hidden shadow-inner min-h-[500px]">
          {/* Scrollable Container */}
          <div className="w-full overflow-auto max-h-[600px] custom-scrollbar p-6">
            <div 
              className="relative" 
              style={{ width: graphLayout.width, height: graphLayout.height }}
            >
              {/* Background SVG Canvas for connections */}
              <svg 
                className="absolute inset-0 pointer-events-none w-full h-full"
                style={{ width: graphLayout.width, height: graphLayout.height }}
              >
                {/* Arrow markers */}
                <defs>
                  <marker
                    id="arrow"
                    viewBox="0 0 10 10"
                    refX="20"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(44, 37, 34, 0.25)" />
                  </marker>
                  <marker
                    id="arrow-active"
                    viewBox="0 0 10 10"
                    refX="20"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#E07A5F" strokeWidth="1" />
                  </marker>
                </defs>

                {/* Draw connecting lines */}
                {graphLayout.edges.map((edge) => {
                  // Determine highlights
                  const isHighlighted = 
                    hoveredNodeId === edge.to.id || 
                    hoveredNodeId === edge.from.id ||
                    selectedNodeId === edge.to.id ||
                    selectedNodeId === edge.from.id;

                  // Draw clean bezier curves between steps instead of flat lines for a premium aesthetic
                  const dx = edge.to.x - edge.from.x;
                  const cx1 = edge.from.x + dx * 0.4;
                  const cy1 = edge.from.y;
                  const cx2 = edge.from.x + dx * 0.6;
                  const cy2 = edge.to.y;

                  return (
                    <path
                      key={edge.id}
                      d={`M ${edge.from.x} ${edge.from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${edge.to.x} ${edge.to.y}`}
                      fill="none"
                      stroke={isHighlighted ? '#E07A5F' : 'rgba(44, 37, 34, 0.15)'}
                      strokeWidth={isHighlighted ? 2.5 : 1.5}
                      strokeDasharray={isHighlighted ? '0' : '4 4'}
                      markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow)'}
                      className="transition-all duration-300"
                    />
                  );
                })}
              </svg>

              {/* Absolute-positioned HTML interactive node circles */}
              {graphLayout.nodes.map((node) => {
                const isSelected = selectedNodeId === node.technique.id;
                
                // Color mapping based on mastery
                let nodeColorClass = 'border-kitchen-brown/10 bg-cream';
                let indicatorColor = 'bg-kitchen-brown/20';
                
                if (node.technique.mastery >= 80) {
                  nodeColorClass = 'border-kitchen-sage/40 bg-white shadow-sm';
                  indicatorColor = 'bg-kitchen-sage';
                } else if (node.technique.mastery >= 50) {
                  nodeColorClass = 'border-kitchen-terracotta/40 bg-white shadow-sm';
                  indicatorColor = 'bg-kitchen-terracotta';
                } else if (node.technique.mastery > 0) {
                  nodeColorClass = 'border-kitchen-yellow/80 bg-white shadow-sm';
                  indicatorColor = 'bg-kitchen-yellow border border-kitchen-brown/20';
                }

                if (isSelected) {
                  nodeColorClass = 'border-2 border-kitchen-terracotta bg-white shadow-md ring-4 ring-kitchen-terracotta/10';
                }

                return (
                  <div
                    key={node.technique.id}
                    className={`absolute w-44 p-3 rounded-2xl border text-center cursor-pointer graph-node z-10 ${nodeColorClass}`}
                    style={{ 
                      left: node.x - 88, // Center horizontally (width / 2)
                      top: node.y - 45,  // Center vertically
                    }}
                    onClick={() => setSelectedNodeId(isSelected ? null : node.technique.id)}
                    onMouseEnter={() => setHoveredNodeId(node.technique.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                  >
                    <span className="block text-[8px] font-bold text-kitchen-brown/40 uppercase tracking-widest leading-none mb-1">
                      {node.technique.category}
                    </span>
                    <span className="block text-xs font-bold text-kitchen-brown leading-tight truncate">
                      {node.technique.name}
                    </span>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                      <span className={`w-2 h-2 rounded-full ${indicatorColor}`} />
                      <span className="text-[10px] font-bold text-kitchen-brown/60">
                        {node.technique.mastery}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick instructions floating badge */}
          <div className="absolute top-4 left-4 bg-cream/90 border border-kitchen-brown/10 p-2.5 rounded-xl flex items-center gap-2 max-w-xs shadow z-20 pointer-events-none">
            <Info className="w-4 h-4 text-kitchen-terracotta shrink-0" />
            <span className="text-[10px] font-bold text-kitchen-brown/65">
              Click node to show details. Hover to trace dependencies.
            </span>
          </div>

          {/* Side Drawer details panel */}
          {selectedNode && (
            <div className="absolute right-4 bottom-4 top-4 w-80 sm:w-96 bg-cream/95 backdrop-blur-md border border-kitchen-brown/10 p-5 rounded-2xl shadow-xl z-30 flex flex-col justify-between animate-slide-in">
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-1">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/40">
                      {selectedNode.category}
                    </span>
                    <h4 className="text-base font-extrabold text-kitchen-brown leading-tight mt-0.5">
                      {selectedNode.name}
                    </h4>
                  </div>
                  <button 
                    onClick={() => setSelectedNodeId(null)}
                    className="p-1 hover:bg-kitchen-brown/5 rounded-lg text-kitchen-brown/40 hover:text-kitchen-brown shrink-0"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* AI Illustration / Cinematic Player */}
                {selectedNode.image && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-kitchen-brown/40">
                      <span>Visual Guide</span>
                      <div className="flex items-center gap-1 bg-kitchen-brown/5 p-0.5 rounded-lg border border-kitchen-brown/10 shadow-inner select-none cursor-pointer" onClick={() => setShowMotion(!showMotion)}>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] transition-all font-black ${!showMotion ? 'bg-cream text-kitchen-brown shadow-sm' : 'text-kitchen-brown/65'}`}>
                          Photo
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[8px] transition-all font-black ${showMotion ? 'bg-cream text-kitchen-brown shadow-sm' : 'text-kitchen-brown/65'}`}>
                          Motion
                        </span>
                      </div>
                    </div>
                    {showMotion ? (
                      <CinematicPlayer 
                        image={selectedNode.image} 
                        name={selectedNode.name} 
                        video={selectedNode.video}
                        instructions={selectedNode.instructions}
                        cues={selectedNode.cues}
                      />
                    ) : (
                      <img 
                        src={selectedNode.image} 
                        alt={selectedNode.name} 
                        className="w-full h-40 object-cover rounded-xl border border-kitchen-brown/10 shadow-sm"
                      />
                    )}
                  </div>
                )}

                {/* Description */}
                <p className="text-xs text-kitchen-brown/70 leading-relaxed italic">
                  {selectedNode.description}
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
                    ) : null}
                </p>

                {/* Mastery Level */}
                <div className="space-y-1.5 bg-kitchen-brown/5 p-3 rounded-xl">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/45 block">
                    Your Mastery Level
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-black text-kitchen-brown">
                      {selectedNode.mastery}%
                    </span>
                    <span className="text-[9px] font-bold text-kitchen-brown/60 uppercase">
                      {selectedNode.mastery >= 80 ? 'Mastered' : selectedNode.mastery >= 50 ? 'Intermediate' : selectedNode.mastery > 0 ? 'Practicing' : 'Not started'}
                    </span>
                  </div>
                  <div className="w-full bg-kitchen-brown/10 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        selectedNode.mastery >= 80 
                          ? 'bg-kitchen-sage' 
                          : selectedNode.mastery >= 50 
                            ? 'bg-kitchen-terracotta' 
                            : selectedNode.mastery > 0 
                              ? 'bg-kitchen-yellow' 
                              : 'bg-kitchen-brown/20'
                      }`}
                      style={{ width: `${selectedNode.mastery}%` }}
                    />
                  </div>
                </div>

                {/* Prerequisites */}
                <div className="space-y-1.5">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                    Prerequisites
                  </span>
                  {selectedNode.prerequisites.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedNode.prerequisites.map((pId) => {
                        const name = techniques.find(t => t.id === pId)?.name || pId;
                        return (
                          <span 
                            key={pId}
                            className="bg-kitchen-brown/5 text-kitchen-brown/70 text-[9px] font-bold px-2 py-0.5 rounded"
                          >
                            {name}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[10px] text-kitchen-brown/40 italic block">
                      No prerequisites required.
                    </span>
                  )}
                </div>

                {/* Capstone Challenges */}
                {linkedRecipes.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="text-[9px] uppercase font-black tracking-widest text-kitchen-brown/40 block">
                      Capstone Challenges
                    </span>
                    <div className="space-y-2">
                      {linkedRecipes.map((recipe) => {
                        const isUnlocked = selectedNode.mastery >= recipe.requiredMastery;
                        return (
                          <div 
                            key={recipe.id} 
                            className={`p-3 rounded-xl border text-xs flex flex-col gap-2 transition-all ${
                              isUnlocked 
                                ? 'bg-cream/40 border-kitchen-sage/20 shadow-sm' 
                                : 'bg-kitchen-brown/5 border-kitchen-brown/10 opacity-70'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-extrabold text-kitchen-brown text-xs">
                                    {recipe.name}
                                  </span>
                                  {recipe.isCompleted && (
                                    <span className="bg-kitchen-sage/15 text-kitchen-sage text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                                      Completed
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-kitchen-brown/60 leading-normal mt-0.5 font-medium">
                                  {recipe.description}
                                </p>
                              </div>
                              
                              <div className="shrink-0 flex flex-col items-end gap-1">
                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                  recipe.difficulty === 'Hard' 
                                    ? 'bg-red-500/10 text-red-600' 
                                    : recipe.difficulty === 'Medium' 
                                      ? 'bg-amber-500/10 text-amber-600' 
                                      : 'bg-green-500/10 text-green-600'
                                }`}>
                                  {recipe.difficulty}
                                </span>
                                <span className="text-[9px] font-extrabold text-kitchen-terracotta">
                                  +{recipe.xpReward} XP
                                </span>
                              </div>
                            </div>

                            {/* Unlock indicator / Action Button */}
                            <div className="flex items-center justify-between pt-2 border-t border-kitchen-brown/5">
                              {isUnlocked ? (
                                <>
                                  <span className="text-[9px] font-extrabold text-kitchen-sage flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-kitchen-sage animate-pulse" />
                                    Unlocked
                                  </span>
                                  <button
                                    onClick={() => {
                                      const startDrillAction = useSkillStore.getState().startDrill;
                                      startDrillAction(selectedNode.id, 30, 'untimed', recipe.id);
                                      window.location.hash = '#/drills';
                                    }}
                                    className="px-2.5 py-1 bg-kitchen-sage hover:bg-kitchen-sage/90 text-cream rounded-lg text-[9px] font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer active:scale-95"
                                  >
                                    Cook Challenge
                                  </button>
                                </>
                              ) : (
                                <>
                                  <span className="text-[9px] font-bold text-kitchen-brown/40 flex items-center gap-1">
                                    🔒 Locked
                                  </span>
                                  <span className="text-[9px] font-bold text-kitchen-terracotta bg-kitchen-terracotta/5 px-2 py-0.5 rounded border border-kitchen-terracotta/10">
                                    Requires {recipe.requiredMastery}% {selectedNode.name} Mastery
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step by step instructions */}
                <div className="space-y-2">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                    Drill Steps Instructions
                  </span>
                  <div className="space-y-2">
                    {selectedNode.instructions.map((step, idx) => (
                      <div key={idx} className="flex gap-2 text-xs text-kitchen-brown/80 leading-relaxed">
                        <span className="font-extrabold text-kitchen-terracotta select-none">{idx + 1}.</span>
                        <p>{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Focus points checklist */}
                <div className="space-y-2">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-kitchen-brown/40 block">
                    Drill Focus Points
                  </span>
                  <div className="space-y-1.5">
                    {selectedNode.focusPoints.map((point, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-kitchen-brown/85 font-medium leading-tight">
                        <Check className="w-4 h-4 text-kitchen-sage shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-kitchen-brown/5 shrink-0 bg-cream/10 flex items-center gap-2">
                <button
                  onClick={() => setActiveVideoTech(selectedNode)}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 border border-kitchen-brown/15 bg-cream hover:bg-kitchen-brown hover:text-cream rounded-xl text-xs font-bold transition-all shadow cursor-pointer text-kitchen-brown"
                  title="Watch Video Guide"
                >
                  <Film className="w-4 h-4" />
                  <span className="hidden sm:inline">Watch Video</span>
                </button>

                <button
                  onClick={() => {
                    const startDrillAction = useSkillStore.getState().startDrill;
                    startDrillAction(selectedNode.id, 15);
                    window.location.hash = '#/drills';
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-kitchen-brown text-cream hover:bg-kitchen-terracotta rounded-xl text-xs font-bold transition-all shadow cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Start Drill (15m)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Custom Technique Modal Dialog */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-kitchen-brown/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-cream border border-kitchen-brown/15 p-6 rounded-3xl w-full max-w-md shadow-2xl relative animate-scale-in">
            <button
              onClick={() => setIsAddOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-kitchen-brown/5 rounded-lg text-kitchen-brown/40 hover:text-kitchen-brown"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <h3 className="text-base font-extrabold text-kitchen-brown mb-1 flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-kitchen-terracotta" />
              <span>Add Custom Technique</span>
            </h3>
            <p className="text-xs text-kitchen-brown/50 mb-4">
              Expand your mastery path by documenting custom exercises.
            </p>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Technique Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Julienne Cut, Hollandaise Sauce..."
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/35"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 font-semibold"
                  >
                    <option value="Prep">Prep</option>
                    <option value="Cooking">Cooking</option>
                    <option value="Sauces">Sauces</option>
                    <option value="Baking">Baking</option>
                    <option value="Technique">Technique</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Description
                  </label>
                  <textarea
                    placeholder="Describe the technique and why it's important..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/35 h-20 resize-none font-medium"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Drill Steps (One per line)
                  </label>
                  <textarea
                    placeholder="Step 1: Prep pan...&#10;Step 2: Sear protein..."
                    value={newInstructions}
                    onChange={(e) => setNewInstructions(e.target.value)}
                    className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/35 h-24 resize-none font-mono font-medium"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Focus Points (One per line)
                  </label>
                  <textarea
                    placeholder="Heat preheat time&#10;Crisp skin color"
                    value={newFocusPoints}
                    onChange={(e) => setNewFocusPoints(e.target.value)}
                    className="w-full px-3 py-2 bg-cream border border-kitchen-brown/15 rounded-xl text-xs text-kitchen-brown focus:outline-none focus:border-kitchen-terracotta/40 placeholder-kitchen-brown/35 h-20 resize-none font-mono font-medium"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold tracking-wider text-kitchen-brown/50 block mb-1">
                    Prerequisites (Edges)
                  </label>
                  <div className="max-h-36 overflow-y-auto border border-kitchen-brown/10 rounded-xl p-2 bg-cream/30 space-y-1.5 custom-scrollbar">
                    {techniques.map((t) => (
                      <div 
                        key={t.id}
                        onClick={() => handlePrereqToggle(t.id)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-kitchen-brown/5 cursor-pointer text-xs transition-colors"
                      >
                        <span className="font-medium text-kitchen-brown/70">{t.name}</span>
                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                          newPrereqs.includes(t.id) 
                            ? 'border-kitchen-terracotta bg-kitchen-terracotta text-cream' 
                            : 'border-kitchen-brown/20'
                        }`}>
                          {newPrereqs.includes(t.id) && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    ))}
                    {techniques.length === 0 && (
                      <span className="text-[10px] text-kitchen-brown/40 italic block p-1">
                        No techniques available to link.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-kitchen-brown/10 hover:bg-kitchen-brown/5 text-xs font-bold rounded-xl text-kitchen-brown transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-kitchen-brown text-cream hover:bg-kitchen-terracotta text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
                >
                  Create Technique
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Video Tutorial Modal Dialog */}
      {activeVideoTech && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-cream border border-kitchen-brown/15 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative flex flex-col animate-scale-in">
            {/* Header */}
            <div className="p-4 border-b border-kitchen-brown/5 flex items-center justify-between bg-cream/90 backdrop-blur-sm sticky top-0 z-20">
              <div>
                <span className="text-[9px] uppercase font-black tracking-widest text-kitchen-terracotta">
                  {activeVideoTech.category} Video Guide
                </span>
                <h3 className="text-sm font-extrabold text-kitchen-brown leading-tight">
                  {activeVideoTech.name}
                </h3>
              </div>
              <button
                onClick={() => setActiveVideoTech(null)}
                className="p-1.5 hover:bg-kitchen-brown/5 rounded-lg text-kitchen-brown/40 hover:text-kitchen-brown transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player Section */}
            <div className="p-5 space-y-4">
              {activeVideoTech.image && (
                <div className="w-full relative rounded-2xl overflow-hidden border border-kitchen-brown/10 shadow-inner">
                  <CinematicPlayer 
                    image={activeVideoTech.image} 
                    name={activeVideoTech.name} 
                    instructions={activeVideoTech.instructions}
                    video={activeVideoTech.video}
                    cues={activeVideoTech.cues}
                    heightClass="h-64 sm:h-80"
                  />
                </div>
              )}

              {/* Description & Action */}
              <div className="space-y-3">
                <p className="text-xs text-kitchen-brown/70 leading-relaxed italic">
                  {activeVideoTech.description}
                </p>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-kitchen-brown/5">
                  <button
                    onClick={() => setActiveVideoTech(null)}
                    className="px-4 py-2 border border-kitchen-brown/10 hover:bg-kitchen-brown/5 text-xs font-bold rounded-xl text-kitchen-brown transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      const startDrillAction = useSkillStore.getState().startDrill;
                      startDrillAction(activeVideoTech.id, 15);
                      setActiveVideoTech(null);
                      window.location.hash = '#/drills';
                    }}
                    className="px-4 py-2 bg-kitchen-brown text-cream hover:bg-kitchen-terracotta text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
                  >
                    Start Drill (15m)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
