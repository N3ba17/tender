import { 
  Building2, 
  Plus, 
  Trash2, 
  Edit3, 
  FileText, 
  Calculator, 
  TrendingUp, 
  TrendingDown,
  BarChart3, 
  Users, 
  Download, 
  Save, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ChevronRight, 
  Search, 
  Filter, 
  DollarSign, 
  Percent, 
  Layers, 
  Copy, 
  Eye, 
  Sparkles,
  ArrowUpRight,
  ShieldAlert,
  FileSpreadsheet,
  Package,
  History,
  RefreshCw,
  Sliders,
  Tag,
  ArrowUpDown,
  X,
  Check,
  Truck,
  AlertTriangle,
  Layers3
} from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';

const INITIAL_PROJECTS = [
  {
    id: 'PRJ-2026-081',
    name: 'Metropolitan Commercial Tower',
    client: 'Apex Global Real Estate',
    location: 'Downtown District, Sector 4',
    tenderRef: 'TN-2026-904A',
    submissionDeadline: '2026-09-15',
    type: 'Commercial High-Rise',
    currency: '$',
    status: 'In Progress',
    estimatedBudget: 42000000,
    createdDate: '2026-07-28',
    manager: 'Sarah Jenkins (Lead QS)',
    riskLevel: 'Medium'
  },
  {
    id: 'PRJ-2026-082',
    name: 'Harbor Logistics Park - Phase 2',
    client: 'Maritime Industrial Infra',
    location: 'Port Authority Zone',
    tenderRef: 'MII-LOG-02',
    submissionDeadline: '2026-10-01',
    type: 'Industrial Warehouse',
    currency: '$',
    status: 'Draft',
    estimatedBudget: 18500000,
    createdDate: '2026-08-02',
    manager: 'David Chen (Senior Estimator)',
    riskLevel: 'Low'
  }
];

const INITIAL_BOQ = [
  {
    id: 'sec-1',
    title: '1.0 Substructure & Earthworks',
    items: [
      { id: 'item-101', code: '1.01', description: 'Excavation for basement foundations in all types of soil up to 6m depth including shoring', unit: 'm³', qty: 12500, directRate: 28.50, markupPct: 15 },
      { id: 'item-102', code: '1.02', description: 'Disposal of excavated soil off-site to approved municipal dumping area', unit: 'm³', qty: 11000, directRate: 14.00, markupPct: 12 },
      { id: 'item-103', code: '1.03', description: 'Reinforced Concrete Grade C30/37 in foundation raft slabs including formwork', unit: 'm³', qty: 3200, directRate: 185.00, markupPct: 18 },
      { id: 'item-104', code: '1.04', description: 'High yield deformed steel reinforcement bars (B500B) for substructure', unit: 'Tonne', qty: 450, directRate: 1150.00, markupPct: 15 }
    ]
  },
  {
    id: 'sec-2',
    title: '2.0 Frame & Superstructure',
    items: [
      { id: 'item-201', code: '2.01', description: 'Reinforced concrete columns and shear walls Grade C40/50', unit: 'm³', qty: 4800, directRate: 210.00, markupPct: 18 },
      { id: 'item-202', code: '2.02', description: 'Post-tensioned suspended floor slabs 250mm thick', unit: 'm²', qty: 28500, directRate: 95.00, markupPct: 20 },
      { id: 'item-203', code: '2.03', description: 'Structural steel columns and bracing members S355 including anti-corrosion coating', unit: 'Tonne', qty: 380, directRate: 2800.00, markupPct: 16 }
    ]
  },
  {
    id: 'sec-3',
    title: '3.0 Building Envelope & Façade',
    items: [
      { id: 'item-301', code: '3.01', description: 'Double glazed unitized curtain wall system with low-E glass panels', unit: 'm²', qty: 14200, directRate: 380.00, markupPct: 22 },
      { id: 'item-302', code: '3.02', description: 'Composite aluminum cladding panels with fire-rated core', unit: 'm²', qty: 4500, directRate: 165.00, markupPct: 18 }
    ]
  },
  {
    id: 'sec-4',
    title: '4.0 MEP & Utility Services',
    items: [
      { id: 'item-401', code: '4.01', description: 'HVAC Chilled water system installation including chillers, AHUs and piping network', unit: 'Item', qty: 1, directRate: 3450000.00, markupPct: 15 },
      { id: 'item-402', code: '4.02', description: 'Main electrical distribution boards, transformers and backup generators setup', unit: 'Item', qty: 1, directRate: 2100000.00, markupPct: 15 }
    ]
  }
];

const INITIAL_CATALOG_ITEMS = [
  {
    id: 'CAT-101',
    code: 'MAT-CON-01',
    name: 'Ready-Mix Concrete Grade C30/37',
    category: 'Concrete & Earthworks',
    unit: 'm³',
    directRate: 185.00,
    supplier: 'Cemex Building Supplies',
    lastUpdated: '2026-08-01',
    trend: 'up',
    pctChange: +3.2,
    volatility: 'Low',
    leadTimeDays: 2,
    status: 'Active'
  },
  {
    id: 'CAT-102',
    code: 'MAT-STL-02',
    name: 'High Yield Deformed Rebar B500B (12mm-25mm)',
    category: 'Steel & Metalwork',
    unit: 'Tonne',
    directRate: 1150.00,
    supplier: 'ArcelorMittal Direct',
    lastUpdated: '2026-08-05',
    trend: 'up',
    pctChange: +8.5,
    volatility: 'High',
    leadTimeDays: 14,
    status: 'Price Review'
  },
  {
    id: 'CAT-103',
    code: 'MAT-GLS-03',
    name: 'Double Glazed Low-E Glass Panel Unit 24mm',
    category: 'Facade & Glazing',
    unit: 'm²',
    directRate: 380.00,
    supplier: 'Permasteelisa Group',
    lastUpdated: '2026-07-20',
    trend: 'stable',
    pctChange: 0,
    volatility: 'Medium',
    leadTimeDays: 30,
    status: 'Active'
  },
  {
    id: 'CAT-104',
    code: 'MAT-ELE-04',
    name: 'Armored Copper Cable 4x16mm² XLPE',
    category: 'MEP & Electrical',
    unit: 'm',
    directRate: 42.50,
    supplier: 'Prysmian Cable Systems',
    lastUpdated: '2026-08-08',
    trend: 'up',
    pctChange: +5.0,
    volatility: 'High',
    leadTimeDays: 7,
    status: 'Active'
  },
  {
    id: 'CAT-105',
    code: 'EQP-CRN-05',
    name: '50-Tonne Tower Crane Monthly Hire Rate',
    category: 'Plant & Equipment',
    unit: 'Month',
    directRate: 14500.00,
    supplier: 'Liebherr Plant Hire Co.',
    lastUpdated: '2026-06-15',
    trend: 'down',
    pctChange: -2.1,
    volatility: 'Low',
    leadTimeDays: 21,
    status: 'Active'
  },
  {
    id: 'CAT-106',
    code: 'LBR-MAS-06',
    name: 'Skilled Masonry & Bricklaying Gang (Rate/Hr)',
    category: 'Labor & Resources',
    unit: 'Hour',
    directRate: 38.00,
    supplier: 'BuildPro Trades Agency',
    lastUpdated: '2026-07-10',
    trend: 'stable',
    pctChange: 0,
    volatility: 'Low',
    leadTimeDays: 1,
    status: 'Active'
  }
];

const INITIAL_PRICE_HISTORY = [
  {
    id: 'HIST-01',
    itemId: 'CAT-102',
    itemCode: 'MAT-STL-02',
    itemName: 'High Yield Deformed Rebar B500B (12mm-25mm)',
    oldPrice: 1060.00,
    newPrice: 1150.00,
    changePct: 8.49,
    date: '2026-08-05',
    updatedBy: 'David Chen (Senior Estimator)',
    reason: 'Global raw scrap metal price surge & shipping surcharge'
  },
  {
    id: 'HIST-02',
    itemId: 'CAT-104',
    itemCode: 'MAT-ELE-04',
    itemName: 'Armored Copper Cable 4x16mm² XLPE',
    oldPrice: 40.48,
    newPrice: 42.50,
    changePct: 4.99,
    date: '2026-08-08',
    updatedBy: 'Sarah Jenkins (Lead QS)',
    reason: 'Copper LME spot rate quarterly indexation'
  },
  {
    id: 'HIST-03',
    itemId: 'CAT-101',
    itemCode: 'MAT-CON-01',
    itemName: 'Ready-Mix Concrete Grade C30/37',
    oldPrice: 179.25,
    newPrice: 185.00,
    changePct: 3.21,
    date: '2026-08-01',
    updatedBy: 'Sarah Jenkins (Lead QS)',
    reason: 'Supplier diesel levy and aggregate transportation cost'
  }
];

const ITEM_CATEGORIES = [
  'All Categories',
  'Concrete & Earthworks',
  'Steel & Metalwork',
  'Facade & Glazing',
  'MEP & Electrical',
  'Plant & Equipment',
  'Labor & Resources'
];

const COLORS = ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4'];

export default function App() {
  const [mainView, setMainView] = useState('boq-manager'); // 'boq-manager' | 'item-catalog'
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState('PRJ-2026-081');
  const [boqData, setBoqData] = useState(INITIAL_BOQ);
  const [activeTab, setActiveTab] = useState('boq'); // 'boq', 'analytics', 'project-info', 'team'
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState(null);

  // Item Tracking & Rate Library State
  const [catalogItems, setCatalogItems] = useState(INITIAL_CATALOG_ITEMS);
  const [priceHistory, setPriceHistory] = useState(INITIAL_PRICE_HISTORY);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('All Categories');
  
  // Modals for Catalog CRUD & Price updates
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null = Create, object = Edit
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [priceUpdateTarget, setPriceUpdateTarget] = useState(null);
  const [newDirectRate, setNewDirectRate] = useState('');
  const [priceChangeReason, setPriceChangeReason] = useState('');

  // Bulk Price Update Modal
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('Steel & Metalwork');
  const [bulkPercentage, setBulkPercentage] = useState('5.0');
  const [bulkReason, setBulkReason] = useState('Market commodity index adjustment');

  // History Drawer Modal
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyFilterItem, setHistoryFilterItem] = useState(null);

  // New Item Form State
  const [itemFormData, setItemFormData] = useState({
    code: '',
    name: '',
    category: 'Concrete & Earthworks',
    unit: 'm³',
    directRate: '',
    supplier: '',
    volatility: 'Medium',
    leadTimeDays: '7',
    status: 'Active'
  });

  // New Project Form State
  const [newProject, setNewProject] = useState({
    name: '',
    client: '',
    location: '',
    tenderRef: '',
    submissionDeadline: '',
    type: 'Commercial High-Rise',
    currency: '$',
    estimatedBudget: '',
    manager: '',
    riskLevel: 'Medium'
  });

  const activeProject = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId) || projects[0];
  }, [projects, selectedProjectId]);

  // Toast Notification Trigger
  const triggerToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleOpenCreateItem = () => {
    setEditingItem(null);
    setItemFormData({
      code: `MAT-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Concrete & Earthworks',
      unit: 'm³',
      directRate: '',
      supplier: '',
      volatility: 'Medium',
      leadTimeDays: '7',
      status: 'Active'
    });
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (item) => {
    setEditingItem(item);
    setItemFormData({
      code: item.code,
      name: item.name,
      category: item.category,
      unit: item.unit,
      directRate: item.directRate,
      supplier: item.supplier,
      volatility: item.volatility,
      leadTimeDays: item.leadTimeDays,
      status: item.status
    });
    setIsItemModalOpen(true);
  };

  const handleSaveItemSubmit = (e) => {
    e.preventDefault();

    if (!itemFormData.name || !itemFormData.directRate) {
      triggerToast('Please provide an item name and rate', 'error');

      return;
    }

    const rateNum = parseFloat(itemFormData.directRate) || 0;

    if (editingItem) {
      // Edit mode
      setCatalogItems(prev => prev.map(item => {
        if (item.id !== editingItem.id) {
return item;
}

        const oldRate = item.directRate;
        const isRateChanged = oldRate !== rateNum;
        const pctChange = oldRate > 0 ? ((rateNum - oldRate) / oldRate) * 100 : 0;

        // If rate was changed via edit modal, record history log
        if (isRateChanged) {
          const newHistory = {
            id: `HIST-${Date.now()}`,
            itemId: item.id,
            itemCode: item.code,
            itemName: item.name,
            oldPrice: oldRate,
            newPrice: rateNum,
            changePct: pctChange,
            date: new Date().toISOString().split('T')[0],
            updatedBy: activeProject?.manager || 'Tender QS',
            reason: 'Item Master detail update'
          };
          setPriceHistory(h => [newHistory, ...h]);
        }

        return {
          ...item,
          code: itemFormData.code,
          name: itemFormData.name,
          category: itemFormData.category,
          unit: itemFormData.unit,
          directRate: rateNum,
          supplier: itemFormData.supplier,
          volatility: itemFormData.volatility,
          leadTimeDays: parseInt(itemFormData.leadTimeDays) || 1,
          status: itemFormData.status,
          lastUpdated: new Date().toISOString().split('T')[0],
          trend: isRateChanged ? (rateNum > oldRate ? 'up' : 'down') : item.trend,
          pctChange: isRateChanged ? parseFloat(pctChange.toFixed(1)) : item.pctChange
        };
      }));
      triggerToast(`Item "${itemFormData.name}" updated successfully`);
    } else {
      // Create mode
      const newItem = {
        id: `CAT-${Date.now()}`,
        code: itemFormData.code || `MAT-${Math.floor(100 + Math.random() * 900)}`,
        name: itemFormData.name,
        category: itemFormData.category,
        unit: itemFormData.unit,
        directRate: rateNum,
        supplier: itemFormData.supplier || 'Standard Vendor',
        lastUpdated: new Date().toISOString().split('T')[0],
        trend: 'stable',
        pctChange: 0,
        volatility: itemFormData.volatility,
        leadTimeDays: parseInt(itemFormData.leadTimeDays) || 7,
        status: itemFormData.status
      };
      setCatalogItems(prev => [newItem, ...prev]);
      triggerToast(`New item "${newItem.name}" added to master library`);
    }

    setIsItemModalOpen(false);
  };

  const handleDeleteCatalogItem = (itemId, itemName) => {
    setCatalogItems(prev => prev.filter(item => item.id !== itemId));
    triggerToast(`Removed "${itemName}" from catalog`, 'info');
  };

  // Single Item Rate Update Logic
  const handleOpenPriceModal = (item) => {
    setPriceUpdateTarget(item);
    setNewDirectRate(item.directRate.toString());
    setPriceChangeReason('');
    setIsPriceModalOpen(true);
  };

  const handlePriceUpdateSubmit = (e) => {
    e.preventDefault();

    if (!priceUpdateTarget) {
return;
}

    const newRateNum = parseFloat(newDirectRate);

    if (isNaN(newRateNum) || newRateNum < 0) {
      triggerToast('Please enter a valid rate', 'error');

      return;
    }

    const oldRate = priceUpdateTarget.directRate;

    if (oldRate === newRateNum) {
      triggerToast('New rate is identical to current rate', 'info');
      setIsPriceModalOpen(false);

      return;
    }

    const pctChange = oldRate > 0 ? ((newRateNum - oldRate) / oldRate) * 100 : 0;
    const today = new Date().toISOString().split('T')[0];

    // Update catalog item
    setCatalogItems(prev => prev.map(item => {
      if (item.id !== priceUpdateTarget.id) {
return item;
}

      return {
        ...item,
        directRate: newRateNum,
        lastUpdated: today,
        trend: newRateNum > oldRate ? 'up' : 'down',
        pctChange: parseFloat(pctChange.toFixed(1))
      };
    }));

    // Record history
    const historyEntry = {
      id: `HIST-${Date.now()}`,
      itemId: priceUpdateTarget.id,
      itemCode: priceUpdateTarget.code,
      itemName: priceUpdateTarget.name,
      oldPrice: oldRate,
      newPrice: newRateNum,
      changePct: pctChange,
      date: today,
      updatedBy: activeProject?.manager || 'Tender Estimator',
      reason: priceChangeReason || 'Rate revision update'
    };

    setPriceHistory(prev => [historyEntry, ...prev]);
    setIsPriceModalOpen(false);
    triggerToast(`Rate for ${priceUpdateTarget.code} updated to $${newRateNum.toFixed(2)}`);
  };

  // Bulk Price Update Logic
  const handleBulkPriceSubmit = (e) => {
    e.preventDefault();
    const pct = parseFloat(bulkPercentage);

    if (isNaN(pct) || pct === 0) {
      triggerToast('Please enter a valid non-zero percentage', 'error');

      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const factor = 1 + (pct / 100);
    let updatedCount = 0;
    const newLogs = [];

    setCatalogItems(prev => prev.map(item => {
      if (bulkCategory !== 'All Categories' && item.category !== bulkCategory) {
return item;
}

      const oldRate = item.directRate;
      const newRate = parseFloat((oldRate * factor).toFixed(2));
      updatedCount++;

      newLogs.push({
        id: `HIST-${Date.now()}-${item.id}`,
        itemId: item.id,
        itemCode: item.code,
        itemName: item.name,
        oldPrice: oldRate,
        newPrice: newRate,
        changePct: pct,
        date: today,
        updatedBy: 'Bulk Price Tool',
        reason: `[Bulk Adjustment ${pct > 0 ? '+' : ''}${pct}%] ${bulkReason}`
      });

      return {
        ...item,
        directRate: newRate,
        lastUpdated: today,
        trend: pct > 0 ? 'up' : 'down',
        pctChange: parseFloat(pct.toFixed(1))
      };
    }));

    setPriceHistory(prev => [...newLogs, ...prev]);
    setIsBulkModalOpen(false);
    triggerToast(`Batch price update applied to ${updatedCount} items in ${bulkCategory}`);
  };

  // Filtered Catalog Items
  const filteredCatalog = useMemo(() => {
    return catalogItems.filter(item => {
      const matchesCategory = catalogCategory === 'All Categories' || item.category === catalogCategory;
      const q = catalogSearch.toLowerCase().trim();
      const matchesSearch = !q || 
        item.name.toLowerCase().includes(q) || 
        item.code.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [catalogItems, catalogCategory, catalogSearch]);

  const boqCalculations = useMemo(() => {
    let totalDirectCost = 0;
    let totalTenderPrice = 0;
    let totalItemsCount = 0;

    const sectionBreakdowns = boqData.map(sec => {
      let secDirect = 0;
      let secPrice = 0;

      sec.items.forEach(item => {
        const itemDirect = (item.qty || 0) * (item.directRate || 0);
        const itemPrice = itemDirect * (1 + (item.markupPct || 0) / 100);
        secDirect += itemDirect;
        secPrice += itemPrice;
        totalItemsCount++;
      });

      totalDirectCost += secDirect;
      totalTenderPrice += secPrice;

      return {
        name: sec.title.replace(/^\d+\.\d+\s*/, ''),
        directCost: secDirect,
        tenderPrice: secPrice,
        marginAmount: secPrice - secDirect,
        markupPct: secDirect > 0 ? ((secPrice - secDirect) / secDirect) * 100 : 0
      };
    });

    const totalMargin = totalTenderPrice - totalDirectCost;
    const overallMarkupPct = totalDirectCost > 0 ? (totalMargin / totalDirectCost) * 100 : 0;
    const overallMarginPct = totalTenderPrice > 0 ? (totalMargin / totalTenderPrice) * 100 : 0;

    return {
      totalDirectCost,
      totalTenderPrice,
      totalMargin,
      overallMarkupPct,
      overallMarginPct,
      totalItemsCount,
      sectionBreakdowns
    };
  }, [boqData]);

  const handleItemChange = (secId, itemId, field, value) => {
    setBoqData(prev => prev.map(sec => {
      if (sec.id !== secId) {
return sec;
}

      return {
        ...sec,
        items: sec.items.map(item => {
          if (item.id !== itemId) {
return item;
}

          const numValue = (field === 'qty' || field === 'directRate' || field === 'markupPct') ? parseFloat(value) || 0 : value;

          return { ...item, [field]: numValue };
        })
      };
    }));
  };

  const handleAddItem = (secId) => {
    setBoqData(prev => prev.map(sec => {
      if (sec.id !== secId) {
return sec;
}

      const newItemCode = `${sec.title.split(' ')[0]}.${(sec.items.length + 1).toString().padStart(2, '0')}`;

      return {
        ...sec,
        items: [
          ...sec.items,
          {
            id: `item-${Date.now()}`,
            code: newItemCode,
            description: 'New Bill Line Item',
            unit: 'm²',
            qty: 100,
            directRate: 50.0,
            markupPct: 15
          }
        ]
      };
    }));
    triggerToast('Line item added successfully');
  };

  const handleDeleteItem = (secId, itemId) => {
    setBoqData(prev => prev.map(sec => {
      if (sec.id !== secId) {
return sec;
}

      return {
        ...sec,
        items: sec.items.filter(item => item.id !== itemId)
      };
    }));
    triggerToast('Line item removed', 'info');
  };

  const handleAddSection = () => {
    const nextSecNum = boqData.length + 1;
    const newSec = {
      id: `sec-${Date.now()}`,
      title: `${nextSecNum}.0 New Works Section`,
      items: [
        {
          id: `item-${Date.now()}-1`,
          code: `${nextSecNum}.01`,
          description: 'Initial section line item',
          unit: 'Item',
          qty: 1,
          directRate: 1000,
          markupPct: 15
        }
      ]
    };
    setBoqData(prev => [...prev, newSec]);
    triggerToast('New BOQ section created');
  };

  const handleDeleteSection = (secId) => {
    if (boqData.length <= 1) {
      triggerToast('Cannot delete the only section in BOQ', 'error');

      return;
    }

    setBoqData(prev => prev.filter(sec => sec.id !== secId));
    triggerToast('Section deleted', 'info');
  };

  const handleCreateProjectSubmit = (e) => {
    e.preventDefault();

    if (!newProject.name || !newProject.client || !newProject.submissionDeadline) {
      triggerToast('Please fill in required fields', 'error');

      return;
    }

    const created = {
      ...newProject,
      id: `PRJ-2026-${Math.floor(100 + Math.random() * 900)}`,
      createdDate: new Date().toISOString().split('T')[0],
      status: 'Draft',
      estimatedBudget: parseFloat(newProject.estimatedBudget) || 0
    };

    setProjects(prev => [created, ...prev]);
    setSelectedProjectId(created.id);
    setIsCreateModalOpen(false);
    triggerToast(`Project "${created.name}" created successfully!`);

    // Reset form
    setNewProject({
      name: '',
      client: '',
      location: '',
      tenderRef: '',
      submissionDeadline: '',
      type: 'Commercial High-Rise',
      currency: '$',
      estimatedBudget: '',
      manager: '',
      riskLevel: 'Medium'
    });
  };

  const filteredBoq = useMemo(() => {
    if (!searchQuery.trim()) {
return boqData;
}

    const q = searchQuery.toLowerCase();

    return boqData.map(sec => ({
      ...sec,
      items: sec.items.filter(item => 
        item.description.toLowerCase().includes(q) || 
        item.code.toLowerCase().includes(q) ||
        sec.title.toLowerCase().includes(q)
      )
    })).filter(sec => sec.items.length > 0);
  }, [boqData, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans antialiased selection:bg-amber-500 selection:text-slate-950">
      
      {/* HEADER WITH VIEW SWITCHER */}
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-tr from-amber-500 to-amber-400 p-2 rounded-lg text-slate-950 shadow-lg shadow-amber-500/20">
                <Building2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-lg tracking-tight text-white">ConstructEngine</span>
                  <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs px-2 py-0.5 rounded font-mono font-medium">TENDER BOQ HUB</span>
                </div>
                <p className="text-xs text-slate-400">Commercial Tender Estimating & Cost Management</p>
              </div>
            </div>

            {/* Main Page View Switcher Tabs */}
            <nav className="hidden md:flex items-center space-x-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setMainView('boq-manager')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                  mainView === 'boq-manager'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>BOQ Estimator</span>
              </button>

              <button
                onClick={() => setMainView('item-catalog')}
                className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                  mainView === 'item-catalog'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Item Master & Price Library</span>
                <span className="bg-slate-800 text-amber-400 font-mono text-[10px] px-1.5 py-0.2 rounded border border-slate-700">
                  {catalogItems.length}
                </span>
              </button>
            </nav>
          </div>

          <div className="flex items-center space-x-3">
            {mainView === 'boq-manager' ? (
              <>
                <div className="relative">
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="bg-slate-800/90 border border-slate-700 text-slate-200 text-sm rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 block w-56 sm:w-64 p-2 transition"
                  >
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="inline-flex items-center space-x-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold px-3.5 py-2 rounded-lg transition shadow-md shadow-amber-500/10 text-xs sm:text-sm"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span className="hidden sm:inline">New Project</span>
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsBulkModalOpen(true)}
                  className="inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs font-semibold px-3 py-2 rounded-lg transition"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Batch Price Adjust</span>
                </button>

                <button
                  onClick={handleOpenCreateItem}
                  className="inline-flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3.5 py-2 rounded-lg transition shadow"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Master Item</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* SUB-HEADER / SUMMARY TOOLBAR */}
      {mainView === 'boq-manager' && (
        <div className="bg-slate-800/50 border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-xl font-bold text-white">{activeProject.name}</h1>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    activeProject.status === 'In Progress' 
                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' 
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  }`}>
                    {activeProject.status}
                  </span>
                  <span className="text-xs text-slate-400 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded">
                    Ref: {activeProject.tenderRef}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center text-xs text-slate-400 gap-x-6 gap-y-1">
                  <span><strong className="text-slate-300">Client:</strong> {activeProject.client}</span>
                  <span><strong className="text-slate-300">Location:</strong> {activeProject.location}</span>
                  <span><strong className="text-slate-300">Deadline:</strong> {activeProject.submissionDeadline}</span>
                  <span><strong className="text-slate-300">Lead QS:</strong> {activeProject.manager || 'Unassigned'}</span>
                </div>
              </div>

              {/* Quick Financial Summary Badges */}
              <div className="flex items-center space-x-3 bg-slate-900/80 p-2.5 rounded-xl border border-slate-700/60">
                <div className="px-3 border-r border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Direct Cost</span>
                  <span className="text-sm font-semibold font-mono text-slate-200">
                    {activeProject.currency}{boqCalculations.totalDirectCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="px-3 border-r border-slate-800">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Total Tender</span>
                  <span className="text-sm font-bold font-mono text-amber-400">
                    {activeProject.currency}{boqCalculations.totalTenderPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="px-3">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Target Margin</span>
                  <span className="text-sm font-bold font-mono text-emerald-400 flex items-center space-x-1">
                    <span>{boqCalculations.overallMarginPct.toFixed(1)}%</span>
                    <TrendingUp className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>

            {/* BOQ Sub Tabs */}
            <div className="mt-6 flex space-x-1 border-b border-slate-700/60 text-sm font-medium">
              <button
                onClick={() => setActiveTab('boq')}
                className={`flex items-center space-x-2 py-2.5 px-4 border-b-2 font-semibold transition ${
                  activeTab === 'boq' 
                    ? 'border-amber-400 text-amber-400 bg-amber-400/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <Calculator className="w-4 h-4" />
                <span>Bill of Quantities (BOQ)</span>
                <span className="ml-1.5 text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                  {boqCalculations.totalItemsCount} items
                </span>
              </button>

              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center space-x-2 py-2.5 px-4 border-b-2 font-semibold transition ${
                  activeTab === 'analytics' 
                    ? 'border-amber-400 text-amber-400 bg-amber-400/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Cost Analytics & Markup</span>
              </button>

              <button
                onClick={() => setActiveTab('project-info')}
                className={`flex items-center space-x-2 py-2.5 px-4 border-b-2 font-semibold transition ${
                  activeTab === 'project-info' 
                    ? 'border-amber-400 text-amber-400 bg-amber-400/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>Project Specification</span>
              </button>

              <button
                onClick={() => setActiveTab('team')}
                className={`flex items-center space-x-2 py-2.5 px-4 border-b-2 font-semibold transition ${
                  activeTab === 'team' 
                    ? 'border-amber-400 text-amber-400 bg-amber-400/5' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Tender Workflow & Team</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEW CONTAINER */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Toast Notification Banner */}
        {notification && (
          <div className={`mb-4 p-3.5 rounded-lg border text-sm font-medium flex items-center justify-between transition-all duration-300 ${
            notification.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-300' :
            notification.type === 'info' ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' :
            'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}>
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{notification.message}</span>
            </div>
          </div>
        )}

        {/* ==================== PAGE 1: BOQ MANAGER ==================== */}
        {mainView === 'boq-manager' && (
          <>
            {/* TAB 1: BOQ EDITOR & BUILDER */}
            {activeTab === 'boq' && (
              <div className="space-y-6">
                
                {/* BOQ Toolbar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-800 p-3.5 rounded-xl border border-slate-700/80">
                  <div className="relative flex-grow max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search item code, description or section..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-sm rounded-lg pl-9 pr-3 py-2 text-slate-200 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleAddSection}
                      className="inline-flex items-center space-x-1.5 bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold px-3.5 py-2 rounded-lg transition border border-slate-600"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Section</span>
                    </button>

                    <button
                      onClick={() => triggerToast('BOQ exported to XLSX format', 'info')}
                      className="inline-flex items-center space-x-1.5 bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold px-3.5 py-2 rounded-lg transition border border-slate-600"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Export Excel</span>
                    </button>

                    <button
                      onClick={() => triggerToast('BOQ saved as Tender Draft')}
                      className="inline-flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-4 py-2 rounded-lg transition shadow"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Draft</span>
                    </button>
                  </div>
                </div>

                {/* BOQ Sections List */}
                {filteredBoq.map((section) => {
                  const secDirectSum = section.items.reduce((acc, it) => acc + (it.qty * it.directRate), 0);
                  const secTenderSum = section.items.reduce((acc, it) => acc + (it.qty * it.directRate * (1 + it.markupPct/100)), 0);

                  return (
                    <div key={section.id} className="bg-slate-800/90 rounded-xl border border-slate-700/80 overflow-hidden shadow-lg">
                      {/* Section Header */}
                      <div className="bg-slate-800 p-4 border-b border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <Layers className="w-4 h-4 text-amber-400" />
                          <input
                            type="text"
                            value={section.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setBoqData(prev => prev.map(s => s.id === section.id ? { ...s, title: val } : s));
                            }}
                            className="bg-transparent font-bold text-white text-base focus:bg-slate-900/60 rounded px-2 py-1 border border-transparent hover:border-slate-600 focus:border-amber-500 focus:outline-none w-80 sm:w-96"
                          />
                        </div>

                        <div className="flex items-center space-x-4">
                          <div className="text-xs text-right font-mono">
                            <span className="text-slate-400">Subtotal: </span>
                            <span className="text-amber-400 font-bold ml-1">
                              {activeProject.currency}{secTenderSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>

                          <button
                            onClick={() => handleAddItem(section.id)}
                            className="text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2.5 py-1 rounded transition flex items-center space-x-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Item</span>
                          </button>

                          <button
                            onClick={() => handleDeleteSection(section.id)}
                            className="text-slate-400 hover:text-red-400 p-1 transition"
                            title="Delete Section"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Section Items Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-900/60 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-700/50">
                              <th className="py-3 px-3 w-16">Item</th>
                              <th className="py-3 px-3">Description</th>
                              <th className="py-3 px-3 w-20">Unit</th>
                              <th className="py-3 px-3 w-24 text-right">Qty</th>
                              <th className="py-3 px-3 w-28 text-right">Direct Rate</th>
                              <th className="py-3 px-3 w-24 text-right">Markup %</th>
                              <th className="py-3 px-3 w-32 text-right">Tender Rate</th>
                              <th className="py-3 px-3 w-36 text-right">Total Amount</th>
                              <th className="py-3 px-3 w-12 text-center"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-700/40 font-mono text-slate-200">
                            {section.items.map((item) => {
                              const directRate = item.directRate || 0;
                              const markupPct = item.markupPct || 0;
                              const qty = item.qty || 0;
                              const tenderRate = directRate * (1 + markupPct / 100);
                              const totalAmount = qty * tenderRate;

                              return (
                                <tr key={item.id} className="hover:bg-slate-700/30 transition group">
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="text"
                                      value={item.code}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'code', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-1.5 py-1 font-mono text-xs text-amber-400 text-center focus:outline-none focus:border-amber-500"
                                    />
                                  </td>

                                  <td className="py-2.5 px-3 font-sans">
                                    <textarea
                                      rows={1}
                                      value={item.description}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'description', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
                                    />
                                  </td>

                                  <td className="py-2.5 px-3">
                                    <select
                                      value={item.unit}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'unit', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-1.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-amber-500"
                                    >
                                      <option value="m³">m³</option>
                                      <option value="m²">m²</option>
                                      <option value="m">m</option>
                                      <option value="Tonne">Tonne</option>
                                      <option value="kg">kg</option>
                                      <option value="Item">Item</option>
                                      <option value="Lump Sum">Lump Sum</option>
                                      <option value="Nr">Nr</option>
                                    </select>
                                  </td>

                                  <td className="py-2.5 px-3 text-right">
                                    <input
                                      type="number"
                                      value={item.qty}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'qty', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-1.5 py-1 text-xs text-right font-mono focus:outline-none focus:border-amber-500"
                                    />
                                  </td>

                                  <td className="py-2.5 px-3 text-right">
                                    <input
                                      type="number"
                                      step="0.01"
                                      value={item.directRate}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'directRate', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-1.5 py-1 text-xs text-right font-mono text-slate-300 focus:outline-none focus:border-amber-500"
                                    />
                                  </td>

                                  <td className="py-2.5 px-3 text-right">
                                    <input
                                      type="number"
                                      step="0.5"
                                      value={item.markupPct}
                                      onChange={(e) => handleItemChange(section.id, item.id, 'markupPct', e.target.value)}
                                      className="w-full bg-slate-900/50 border border-slate-700 rounded px-1.5 py-1 text-xs text-right font-mono text-emerald-400 focus:outline-none focus:border-amber-500"
                                    />
                                  </td>

                                  <td className="py-2.5 px-3 text-right font-bold text-slate-200">
                                    {activeProject.currency}{tenderRate.toFixed(2)}
                                  </td>

                                  <td className="py-2.5 px-3 text-right font-bold text-amber-400">
                                    {activeProject.currency}{totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>

                                  <td className="py-2.5 px-3 text-center">
                                    <button
                                      onClick={() => handleDeleteItem(section.id, item.id)}
                                      className="text-slate-500 hover:text-red-400 transition"
                                      title="Remove line item"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB 2: COST ANALYTICS & MARKUP ANALYSIS */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-medium">Total Estimated Direct Cost</span>
                    <div className="text-2xl font-bold font-mono text-slate-100 mt-1">
                      {activeProject.currency}{boqCalculations.totalDirectCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Base labor, material & plant cost</div>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-medium">Gross Margin / Contingency</span>
                    <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                      {activeProject.currency}{boqCalculations.totalMargin.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <div className="text-xs text-emerald-500/80 mt-1">{boqCalculations.overallMarkupPct.toFixed(2)}% Overall Markup</div>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-medium">Final Tender Submission Price</span>
                    <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                      {activeProject.currency}{boqCalculations.totalTenderPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Total Client Offer Value</div>
                  </div>

                  <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                    <span className="text-xs text-slate-400 font-medium">Client Target Budget</span>
                    <div className="text-2xl font-bold font-mono text-blue-400 mt-1">
                      {activeProject.currency}{activeProject.estimatedBudget.toLocaleString()}
                    </div>
                    <div className={`text-xs mt-1 ${
                      boqCalculations.totalTenderPrice <= activeProject.estimatedBudget 
                        ? 'text-emerald-400' 
                        : 'text-red-400 font-semibold'
                    }`}>
                      {boqCalculations.totalTenderPrice <= activeProject.estimatedBudget 
                        ? '✓ Within Client Budget' 
                        : '⚠ Exceeds Budget Target'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-white mb-1 flex items-center space-x-2">
                      <BarChart3 className="w-4 h-4 text-amber-400" />
                      <span>Cost Comparison by Works Section</span>
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">Direct cost vs Total Tender price per category</p>
                    
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={boqCalculations.sectionBreakdowns}>
                          <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#f8fafc' }}
                            formatter={(val) => [`$${Number(val).toLocaleString()}`, '']}
                          />
                          <Bar dataKey="directCost" name="Direct Cost" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="tenderPrice" name="Tender Price" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-white mb-1 flex items-center space-x-2">
                      <PieChart className="w-4 h-4 text-emerald-400" />
                      <span>Tender Value Distribution</span>
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">Percentage contribution to overall tender value</p>
                    
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={boqCalculations.sectionBreakdowns}
                            dataKey="tenderPrice"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            outerRadius={90}
                            innerRadius={50}
                            paddingAngle={4}
                            label={({ name, percent }) => `${name.substring(0, 10)}... (${(percent * 100).toFixed(0)}%)`}
                            labelLine={false}
                          >
                            {boqCalculations.sectionBreakdowns.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#f8fafc' }}
                            formatter={(val) => `$${Number(val).toLocaleString()}`}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PROJECT SPECIFICATION */}
            {activeTab === 'project-info' && (
              <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-6">
                <div className="flex justify-between items-center border-b border-slate-700 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">Project Tender Overview</h2>
                    <p className="text-xs text-slate-400">Core parameters and parameters defined for this estimate</p>
                  </div>
                  <button 
                    onClick={() => triggerToast('Project metadata updated')}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg transition"
                  >
                    Save Details
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Project Name</label>
                    <input type="text" value={activeProject.name} readOnly className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Client Name</label>
                    <input type="text" value={activeProject.client} readOnly className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-semibold mb-1">Tender Reference No.</label>
                    <input type="text" value={activeProject.tenderRef} readOnly className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 font-mono" />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: TENDER WORKFLOW */}
            {activeTab === 'team' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-6">
                  <h3 className="text-base font-bold text-white">Tender Submission Pipeline</h3>
                  <div className="relative border-l-2 border-slate-700 ml-3 space-y-8 pl-6">
                    <div className="relative">
                      <div className="absolute -left-[31px] top-0 bg-emerald-500 text-slate-950 rounded-full p-1">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-white">1. Initial Quantity Take-off</h4>
                        <span className="text-xs text-emerald-400 font-mono">Completed</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">Structural & MEP measurements imported into BOQ draft.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ==================== PAGE 2: MASTER ITEM TRACKING & PRICE LIBRARY ==================== */}
        {mainView === 'item-catalog' && (
          <div className="space-y-6">
            
            {/* ITEM TRACKING SUMMARY STATS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700/80 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-medium">Total Tracked Items</span>
                  <div className="text-2xl font-bold font-mono text-white mt-1">{catalogItems.length}</div>
                  <span className="text-[11px] text-slate-500">Across {ITEM_CATEGORIES.length - 1} trade categories</span>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-700/60 text-amber-400">
                  <Package className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700/80 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-medium">High Fluctuation Items</span>
                  <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                    {catalogItems.filter(i => i.volatility === 'High').length}
                  </div>
                  <span className="text-[11px] text-amber-500/80">Requires weekly rate index update</span>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-700/60 text-amber-400">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700/80 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-medium">Price Revisions Logged</span>
                  <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                    {priceHistory.length}
                  </div>
                  <span className="text-[11px] text-emerald-500/80">Audit log rate change entries</span>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-700/60 text-emerald-400">
                  <History className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700/80 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-medium">Master Rate Status</span>
                  <div className="text-2xl font-bold font-mono text-blue-400 mt-1">Sync OK</div>
                  <span className="text-[11px] text-slate-400">Last synchronized today</span>
                </div>
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-700/60 text-blue-400">
                  <RefreshCw className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* CATALOG SEARCH & FILTER TOOLBAR */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-800 p-4 rounded-xl border border-slate-700/80">
              <div className="flex flex-col sm:flex-row items-center gap-3 flex-grow">
                {/* Search Input */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by code, name, vendor..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-sm rounded-lg pl-9 pr-3 py-2 text-slate-200 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                {/* Category Filter */}
                <div className="w-full sm:w-56">
                  <select
                    value={catalogCategory}
                    onChange={(e) => setCatalogCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-slate-200 text-sm rounded-lg p-2 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    {ITEM_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsHistoryModalOpen(true)}
                  className="inline-flex items-center space-x-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition border border-slate-600"
                >
                  <History className="w-3.5 h-3.5 text-amber-400" />
                  <span>View Price History Audit</span>
                </button>

                <button
                  onClick={() => setIsBulkModalOpen(true)}
                  className="inline-flex items-center space-x-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition border border-slate-600"
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Bulk Rate Adjustment</span>
                </button>

                <button
                  onClick={handleOpenCreateItem}
                  className="inline-flex items-center space-x-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-4 py-2 rounded-lg transition shadow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Item</span>
                </button>
              </div>
            </div>

            {/* CATALOG DATA TABLE */}
            <div className="bg-slate-800 rounded-xl border border-slate-700/80 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900/80 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-700">
                      <th className="py-3.5 px-4 w-28">Code</th>
                      <th className="py-3.5 px-4">Item Name & Details</th>
                      <th className="py-3.5 px-4 w-36">Category</th>
                      <th className="py-3.5 px-4 w-20">Unit</th>
                      <th className="py-3.5 px-4 w-32 text-right">Direct Unit Rate</th>
                      <th className="py-3.5 px-4 w-28 text-center">Price Trend</th>
                      <th className="py-3.5 px-4 w-40">Preferred Vendor</th>
                      <th className="py-3.5 px-4 w-28">Last Sync</th>
                      <th className="py-3.5 px-4 w-28 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50 font-mono text-slate-200">
                    {filteredCatalog.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="py-8 text-center text-slate-500 font-sans">
                          No construction items match your search or category filter.
                        </td>
                      </tr>
                    ) : (
                      filteredCatalog.map(item => (
                        <tr key={item.id} className="hover:bg-slate-700/30 transition">
                          {/* Item Code */}
                          <td className="py-3.5 px-4 font-mono font-semibold text-amber-400">
                            {item.code}
                          </td>

                          {/* Item Name */}
                          <td className="py-3.5 px-4 font-sans">
                            <div className="font-semibold text-slate-100">{item.name}</div>
                            <div className="text-[11px] text-slate-400 flex items-center space-x-2 mt-0.5">
                              <span>Lead Time: {item.leadTimeDays} days</span>
                              <span>•</span>
                              <span className={`px-1.5 py-0.2 rounded text-[10px] ${
                                item.volatility === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                item.volatility === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              }`}>
                                {item.volatility} Risk
                              </span>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3.5 px-4 font-sans text-slate-300">
                            <span className="bg-slate-900 border border-slate-700 px-2 py-0.5 rounded text-[11px]">
                              {item.category}
                            </span>
                          </td>

                          {/* Unit */}
                          <td className="py-3.5 px-4 text-slate-300">
                            {item.unit}
                          </td>

                          {/* Direct Unit Rate */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="text-sm font-bold text-slate-100 font-mono">
                              ${item.directRate.toFixed(2)}
                            </div>
                            <span className="text-[10px] text-slate-400 font-sans block">per {item.unit}</span>
                          </td>

                          {/* Price Trend */}
                          <td className="py-3.5 px-4 text-center font-sans">
                            {item.trend === 'up' && (
                              <span className="inline-flex items-center space-x-1 bg-red-500/10 border border-red-500/20 text-red-400 px-2 py-0.5 rounded text-[11px] font-mono">
                                <TrendingUp className="w-3 h-3" />
                                <span>+{item.pctChange}%</span>
                              </span>
                            )}
                            {item.trend === 'down' && (
                              <span className="inline-flex items-center space-x-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[11px] font-mono">
                                <TrendingDown className="w-3 h-3" />
                                <span>{item.pctChange}%</span>
                              </span>
                            )}
                            {item.trend === 'stable' && (
                              <span className="inline-flex items-center space-x-1 bg-slate-700 text-slate-300 px-2 py-0.5 rounded text-[11px] font-mono">
                                <span>➔ Stable</span>
                              </span>
                            )}
                          </td>

                          {/* Supplier / Vendor */}
                          <td className="py-3.5 px-4 font-sans text-slate-300">
                            <div className="flex items-center space-x-1.5">
                              <Truck className="w-3.5 h-3.5 text-slate-500" />
                              <span className="truncate max-w-[130px]">{item.supplier}</span>
                            </div>
                          </td>

                          {/* Last Updated */}
                          <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                            {item.lastUpdated}
                          </td>

                          {/* Actions CRUD */}
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              {/* Quick Price Update */}
                              <button
                                onClick={() => handleOpenPriceModal(item)}
                                className="p-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded transition border border-amber-500/20"
                                title="Update Rate Price"
                              >
                                <DollarSign className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Item Details */}
                              <button
                                onClick={() => handleOpenEditItem(item)}
                                className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded transition"
                                title="Edit Item Details"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Item */}
                              <button
                                onClick={() => handleDeleteCatalogItem(item.id, item.name)}
                                className="p-1.5 bg-slate-700 hover:bg-red-500/20 text-slate-400 hover:text-red-400 rounded transition"
                                title="Delete Item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* ==================== MODALS & DIALOGS ==================== */}

      {/* MODAL 1: ADD / EDIT MASTER ITEM */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Package className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  {editingItem ? `Edit Master Item: ${editingItem.code}` : 'Add New Item to Master Library'}
                </h3>
              </div>
              <button 
                onClick={() => setIsItemModalOpen(false)} 
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveItemSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Item Code *</label>
                  <input
                    type="text"
                    required
                    value={itemFormData.code}
                    onChange={(e) => setItemFormData({ ...itemFormData, code: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-amber-400 font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Trade Category *</label>
                  <select
                    value={itemFormData.category}
                    onChange={(e) => setItemFormData({ ...itemFormData, category: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    {ITEM_CATEGORIES.filter(c => c !== 'All Categories').map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Item Description / Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ready-Mix Concrete Grade C30/37"
                    value={itemFormData.name}
                    onChange={(e) => setItemFormData({ ...itemFormData, name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Unit of Measure *</label>
                  <select
                    value={itemFormData.unit}
                    onChange={(e) => setItemFormData({ ...itemFormData, unit: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="m³">m³ (Cubic Meter)</option>
                    <option value="m²">m² (Square Meter)</option>
                    <option value="m">m (Linear Meter)</option>
                    <option value="Tonne">Tonne</option>
                    <option value="kg">kg</option>
                    <option value="Hour">Hour</option>
                    <option value="Month">Month</option>
                    <option value="Item">Item</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Base Direct Unit Rate ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="150.00"
                    value={itemFormData.directRate}
                    onChange={(e) => setItemFormData({ ...itemFormData, directRate: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Preferred Supplier / Vendor</label>
                  <input
                    type="text"
                    placeholder="e.g. Cemex Building Supplies"
                    value={itemFormData.supplier}
                    onChange={(e) => setItemFormData({ ...itemFormData, supplier: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Price Volatility Risk</label>
                  <select
                    value={itemFormData.volatility}
                    onChange={(e) => setItemFormData({ ...itemFormData, volatility: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="Low">Low (Stable)</option>
                    <option value="Medium">Medium (Quarterly Review)</option>
                    <option value="High">High (Commodity Volatile)</option>
                  </select>
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow"
                >
                  {editingItem ? 'Save Item Changes' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SINGLE ITEM PRICE UPDATE */}
      {isPriceModalOpen && priceUpdateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <DollarSign className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Update Price Rate: {priceUpdateTarget.code}</h3>
              </div>
              <button 
                onClick={() => setIsPriceModalOpen(false)} 
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePriceUpdateSubmit} className="p-6 space-y-4">
              <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-xs space-y-1">
                <p className="font-bold text-white">{priceUpdateTarget.name}</p>
                <p className="text-slate-400">Current Rate: <span className="text-amber-400 font-mono font-bold">${priceUpdateTarget.directRate.toFixed(2)}</span> per {priceUpdateTarget.unit}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Direct Unit Rate ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newDirectRate}
                  onChange={(e) => setNewDirectRate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-base text-emerald-400 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Reason for Price Change *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Supplier re-quote due to material price surge"
                  value={priceChangeReason}
                  onChange={(e) => setPriceChangeReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsPriceModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow"
                >
                  Update & Record Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: BULK PRICE ADJUSTMENT TOOL */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Batch Category Price Adjustment</h3>
              </div>
              <button 
                onClick={() => setIsBulkModalOpen(false)} 
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBulkPriceSubmit} className="p-6 space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                Apply a uniform percentage increase or decrease across all master library items in a selected trade category.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Target Category *</label>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                >
                  {ITEM_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Price Adjustment Percentage (%) *</label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="+5.0 or -2.5"
                    value={bulkPercentage}
                    onChange={(e) => setBulkPercentage(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-base text-amber-400 font-mono font-bold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">%</span>
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Use positive numbers for inflation/increase, negative for discount/decrease.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Batch Update Justification *</label>
                <input
                  type="text"
                  required
                  value={bulkReason}
                  onChange={(e) => setBulkReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow"
                >
                  Apply Batch Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: PRICE CHANGE HISTORY TIMELINE */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <History className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Rate Revision & Price Audit Trail Log</h3>
              </div>
              <button 
                onClick={() => setIsHistoryModalOpen(false)} 
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
              {priceHistory.length === 0 ? (
                <p className="text-center text-slate-500 text-sm py-8">No rate revisions logged yet.</p>
              ) : (
                <div className="space-y-3 font-sans">
                  {priceHistory.map(log => (
                    <div key={log.id} className="p-3.5 bg-slate-800/80 border border-slate-700/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-mono font-bold text-amber-400">{log.itemCode}</span>
                          <span className="text-sm font-bold text-white">{log.itemName}</span>
                        </div>
                        <p className="text-xs text-slate-400">
                          Reason: <span className="text-slate-200 italic">{log.reason}</span>
                        </p>
                        <p className="text-[11px] text-slate-500">Updated by {log.updatedBy} on {log.date}</p>
                      </div>

                      <div className="text-right flex-shrink-0 font-mono">
                        <div className="text-xs text-slate-400">
                          <span className="line-through">${log.oldPrice.toFixed(2)}</span> → <span className="font-bold text-emerald-400 text-sm">${log.newPrice.toFixed(2)}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          log.changePct >= 0 ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
                        }`}>
                          {log.changePct >= 0 ? `+${log.changePct.toFixed(1)}%` : `${log.changePct.toFixed(1)}%`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-800/50 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-200 transition"
              >
                Close Audit Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {/* ... existing code ... */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-slate-800 px-6 py-4 border-b border-slate-700 flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <Building2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Create New Tender Project</h3>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)} 
                className="text-slate-400 hover:text-white transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProjectSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Horizon High-Rise Residential Tower"
                    value={newProject.name}
                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Urban Heights Developments"
                    value={newProject.client}
                    onChange={(e) => setNewProject({ ...newProject, client: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Submission Deadline *</label>
                  <input
                    type="date"
                    required
                    value={newProject.submissionDeadline}
                    onChange={(e) => setNewProject({ ...newProject, submissionDeadline: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition shadow"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}