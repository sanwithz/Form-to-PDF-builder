
import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { 
  Plus, Trash2, Settings, Eye, Code, Layout, Type, List, CheckSquare, Dot, 
  Heading1, FileText, Calendar, Binary, Image as ImageIcon, FolderOpen, 
  FileCheck, MousePointer2, GripVertical, ArrowRight, AlertCircle, Sparkles,
  Move, AlignLeft, X, Send, ExternalLink, Loader2, Copy, Check, Download, FileCode
} from 'lucide-react';

// --- TYPES ---
export enum FieldType {
  TEXT = 'text',
  TEXTAREA = 'textarea',
  NUMBER = 'number',
  DATE = 'date',
  SELECT = 'select',
  CHECKBOX = 'checkbox',
  RADIO = 'radio',
  IMAGE = 'image',
  HEADER = 'header',
  PARAGRAPH = 'paragraph'
}

export interface FormOption {
  label: string;
  value: string;
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: FormOption[];
  defaultValue?: string;
  helpText?: string;
}

export interface PDFElement {
  id: string;
  fieldId: string;
  x: number;
  y: number;
  fontSize: number;
  bold: boolean;
  labelEnabled: boolean;
  color: string;
  width?: number;
}

export interface FormConfig {
  title: string;
  description: string;
  targetFolderId: string;
  fields: FormField[];
  pdfLayout: PDFElement[];
}

// --- CONSTANTS ---
const THAI_FONTS = {
  THSarabunNew: {
    normal: 'https://sanwithz.github.io/font/THSarabunNew.ttf',
    bold: 'https://sanwithz.github.io/font/THSarabunNewBold.ttf',
    italics: 'https://sanwithz.github.io/font/THSarabunNewItalic.ttf',
    bolditalics: 'https://sanwithz.github.io/font/THSarabunNewBoldItalic.ttf'
  }
};

const FIELD_TEMPLATES: Record<FieldType, any> = {
  [FieldType.TEXT]: { label: 'ข้อความสั้น', placeholder: 'ระบุข้อความ...', required: false },
  [FieldType.TEXTAREA]: { label: 'ข้อความยาว', placeholder: 'ระบุรายละเอียด...', required: false },
  [FieldType.NUMBER]: { label: 'ตัวเลข', placeholder: '0', required: false },
  [FieldType.DATE]: { label: 'วันที่', required: false },
  [FieldType.SELECT]: { 
    label: 'ตัวเลือกแบบดรอปดาวน์', 
    options: [{ label: 'ตัวเลือกที่ 1', value: '1' }, { label: 'ตัวเลือกที่ 2', value: '2' }],
    required: false 
  },
  [FieldType.CHECKBOX]: { 
    label: 'กล่องกาเครื่องหมาย', 
    options: [{ label: 'ตัวเลือกที่ 1', value: '1' }],
    required: false 
  },
  [FieldType.RADIO]: { 
    label: 'เลือกหนึ่งอย่าง', 
    options: [{ label: 'ตัวเลือกที่ 1', value: '1' }, { label: 'ตัวเลือกที่ 2', value: '2' }],
    required: false 
  },
  [FieldType.IMAGE]: { label: 'อัปโหลดรูปภาพ', required: false },
  [FieldType.HEADER]: { label: 'หัวข้อแบบฟอร์ม', required: false },
  [FieldType.PARAGRAPH]: { label: 'ข้อความอธิบายเนื้อหา', required: false },
};

declare const pdfMake: any;

// --- HELPERS ---
const fetchFontAsBase64 = async (url: string): Promise<string> => {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      resolve(base64String.split(',')[1]); 
    };
    reader.readAsDataURL(blob);
  });
};

// --- COMPONENTS ---

const PropertiesPanel: React.FC<{ field: FormField; onUpdate: (updates: Partial<FormField>) => void }> = ({ field, onUpdate }) => {
  const addOption = () => {
    const options = [...(field.options || [])];
    options.push({ label: `Option ${options.length + 1}`, value: `opt_${Date.now()}` });
    onUpdate({ options });
  };
  const removeOption = (index: number) => {
    const options = [...(field.options || [])];
    options.splice(index, 1);
    onUpdate({ options });
  };
  const updateOption = (index: number, label: string) => {
    const options = [...(field.options || [])];
    options[index].label = label;
    options[index].value = label.toLowerCase().replace(/\s+/g, '_');
    onUpdate({ options });
  };
  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
        {/* Changed Settings2 to Settings as Settings2 was not imported */}
        <Settings size={20} className="text-indigo-600" />
        <h2 className="text-lg font-bold text-slate-800">Field Settings</h2>
      </div>
      <div className="space-y-6">
        <div>
          <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Field Label</label>
          <input type="text" value={field.label} onChange={(e) => onUpdate({ label: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900" />
        </div>
        {[FieldType.TEXT, FieldType.TEXTAREA, FieldType.NUMBER].includes(field.type) && (
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Placeholder</label>
            <input type="text" value={field.placeholder || ''} onChange={(e) => onUpdate({ placeholder: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900" />
          </div>
        )}
        {[FieldType.SELECT, FieldType.CHECKBOX, FieldType.RADIO].includes(field.type) && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Options</label>
              <button onClick={addOption} className="text-indigo-600 hover:text-indigo-700 text-xs font-bold flex items-center gap-1"><Plus size={14} /> Add</button>
            </div>
            <div className="space-y-2">
              {field.options?.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="text" value={opt.label} onChange={(e) => updateOption(i, e.target.value)} className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm text-slate-900" />
                  <button onClick={() => removeOption(i)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const PDFDesigner: React.FC<{ config: FormConfig; onLayoutUpdate: (layout: PDFElement[]) => void }> = ({ config, onLayoutUpdate }) => {
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const CANVAS_WIDTH = 595;
  const CANVAS_HEIGHT = 842;
  const SCALE = 0.8; 

  const missingFields = config.fields.filter(f => !config.pdfLayout.some(e => e.fieldId === f.id));

  const handleAddField = (field: FormField) => {
    const newElement: PDFElement = {
      id: `pdf_el_${Date.now()}`,
      fieldId: field.id,
      x: 50,
      y: 50 + (config.pdfLayout.length * 40),
      fontSize: 16,
      bold: false,
      labelEnabled: field.type !== FieldType.IMAGE,
      color: '#000000',
      width: field.type === FieldType.IMAGE ? 150 : undefined
    };
    onLayoutUpdate([...config.pdfLayout, newElement]);
    setSelectedElementId(newElement.id);
  };

  const autoPlaceAll = () => {
    const newLayout = [...config.pdfLayout];
    missingFields.forEach((f, i) => {
      newLayout.push({
        id: `pdf_el_auto_${f.id}_${Date.now()}`,
        fieldId: f.id,
        x: 50,
        y: 80 + (newLayout.length * 35),
        fontSize: 16,
        bold: false,
        labelEnabled: f.type !== FieldType.IMAGE,
        color: '#000000',
        width: f.type === FieldType.IMAGE ? 150 : undefined
      });
    });
    onLayoutUpdate(newLayout);
  };

  const handleDrag = (e: React.MouseEvent, id: string) => {
    if (!canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const onMouseMove = (moveEvent: MouseEvent) => {
      const newX = (moveEvent.clientX - canvasRect.left) / SCALE;
      const newY = (moveEvent.clientY - canvasRect.top) / SCALE;
      onLayoutUpdate(config.pdfLayout.map(el => el.id === id ? { ...el, x: Math.max(0, newX), y: Math.max(0, newY) } : el));
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const selectedElement = config.pdfLayout.find(e => e.id === selectedElementId);

  return (
    <div className="flex flex-1 overflow-hidden bg-slate-100/50">
      <aside className="w-80 bg-white border-r border-slate-200 p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Available Fields</h2>
            {missingFields.length > 0 && (
              <button onClick={autoPlaceAll} className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-1 rounded-md flex items-center gap-1 hover:bg-indigo-100 transition-all">
                <Sparkles size={10} /> Auto-Place All
              </button>
            )}
          </div>
          {missingFields.length > 0 && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-100 rounded-xl flex gap-2 items-start">
               <AlertCircle size={14} className="text-amber-500 mt-0.5 shrink-0" />
               <p className="text-[11px] text-amber-800 leading-tight font-medium">ฟิลด์เหล่านี้ยังไม่ได้วางใน PDF Layout</p>
            </div>
          )}
          <div className="space-y-2">
            {missingFields.map(f => (
              <button key={f.id} onClick={() => handleAddField(f)} className="w-full text-left p-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-indigo-50 text-sm font-bold text-slate-600 flex items-center gap-2">
                <Plus size={14} /> {f.label}
              </button>
            ))}
          </div>
        </div>
        {selectedElement && (
          <div className="border-t border-slate-100 pt-6 space-y-5">
             <div className="flex items-center justify-between">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">Style: {config.fields.find(f => f.id === selectedElement.fieldId)?.label}</h2>
              <button onClick={() => onLayoutUpdate(config.pdfLayout.filter(e => e.id !== selectedElement.id))} className="text-red-400 hover:text-red-500"><Trash2 size={16} /></button>
            </div>
            {config.fields.find(f => f.id === selectedElement.fieldId)?.type === FieldType.IMAGE ? (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-2">Image Width (pt)</label>
                <input type="range" min="20" max="550" value={selectedElement.width || 100} onChange={(e) => onLayoutUpdate(config.pdfLayout.map(el => el.id === selectedElement.id ? { ...el, width: parseInt(e.target.value) } : el))} className="w-full accent-indigo-600" />
              </div>
            ) : (
              <div className="space-y-4">
                <input type="range" min="8" max="72" value={selectedElement.fontSize} onChange={(e) => onLayoutUpdate(config.pdfLayout.map(el => el.id === selectedElement.id ? { ...el, fontSize: parseInt(e.target.value) } : el))} className="w-full" />
                <div className="flex gap-2">
                  <button onClick={() => onLayoutUpdate(config.pdfLayout.map(el => el.id === selectedElement.id ? { ...el, bold: !el.bold } : el))} className={`flex-1 py-2 rounded-lg border text-xs font-bold ${selectedElement.bold ? 'bg-indigo-600 text-white' : 'bg-white'}`}>Bold</button>
                  <button onClick={() => onLayoutUpdate(config.pdfLayout.map(el => el.id === selectedElement.id ? { ...el, labelEnabled: !el.labelEnabled } : el))} className={`flex-1 py-2 rounded-lg border text-xs font-bold ${selectedElement.labelEnabled ? 'bg-indigo-600 text-white' : 'bg-white'}`}>Label</button>
                </div>
                <input type="color" value={selectedElement.color} onChange={(e) => onLayoutUpdate(config.pdfLayout.map(el => el.id === selectedElement.id ? { ...el, color: e.target.value } : el))} className="w-full h-8" />
              </div>
            )}
          </div>
        )}
      </aside>
      <section className="flex-1 overflow-auto p-12 flex justify-center bg-slate-100">
        <div ref={canvasRef} className="bg-white shadow-2xl relative border border-slate-200" style={{ width: CANVAS_WIDTH * SCALE, height: CANVAS_HEIGHT * SCALE }}>
          {config.pdfLayout.map(el => (
            <div key={el.id} onMouseDown={(e) => { setSelectedElementId(el.id); handleDrag(e, el.id); }} className={`absolute cursor-move select-none p-1 border ${selectedElementId === el.id ? 'border-indigo-500 bg-indigo-50/20' : 'border-transparent'}`} style={{ left: el.x * SCALE, top: el.y * SCALE }}>
              <span style={{ fontSize: (el.fontSize || 16) * SCALE, fontWeight: el.bold ? 'bold' : 'normal', color: el.color, fontFamily: 'THSarabunNew' }}>
                {el.width ? '[IMAGE: ' + config.fields.find(f => f.id === el.fieldId)?.label + ']' : (el.labelEnabled ? config.fields.find(f => f.id === el.fieldId)?.label + ': ' : '') + 'Value'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const PreviewModal: React.FC<{ isOpen: boolean; onClose: () => void; config: FormConfig }> = ({ isOpen, onClose, config }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      pdfMake.vfs = pdfMake.vfs || {};
      const [n, b, i, bi] = await Promise.all([
        fetchFontAsBase64(THAI_FONTS.THSarabunNew.normal),
        fetchFontAsBase64(THAI_FONTS.THSarabunNew.bold),
        fetchFontAsBase64(THAI_FONTS.THSarabunNew.italics),
        fetchFontAsBase64(THAI_FONTS.THSarabunNew.bolditalics)
      ]);
      pdfMake.vfs['th-n.ttf'] = n; pdfMake.vfs['th-b.ttf'] = b; pdfMake.vfs['th-i.ttf'] = i; pdfMake.vfs['th-bi.ttf'] = bi;
      pdfMake.fonts = { THSarabunNew: { normal: 'th-n.ttf', bold: 'th-b.ttf', italics: 'th-i.ttf', bolditalics: 'th-bi.ttf' } };

      const fd = new FormData(document.getElementById('previewForm') as HTMLFormElement);
      const content = config.pdfLayout.map(el => {
        const field = config.fields.find(f => f.id === el.fieldId);
        if (field?.type === FieldType.IMAGE) {
          if (previews[field.id]) return { image: previews[field.id], absolutePosition: { x: el.x, y: el.y }, width: el.width || 100 };
          return null;
        }
        let val = fd.get(el.fieldId) as string || '-';
        return { text: (el.labelEnabled ? field?.label + ': ' : '') + val, absolutePosition: { x: el.x, y: el.y }, fontSize: el.fontSize, bold: el.bold, color: el.color };
      }).filter(i => i !== null);

      pdfMake.createPdf({ content, pageSize: 'A4', defaultStyle: { font: 'THSarabunNew' } }).open();
    } catch (e) { alert(e); } finally { setIsGenerating(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-8 py-5 border-b flex justify-between">
          <h2 className="text-xl font-bold">Preview Form</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
          <form id="previewForm" className="space-y-6">
            <h1 className="text-3xl font-black">{config.title}</h1>
            <p className="text-slate-500">{config.description}</p>
            {config.fields.map(f => (
              <div key={f.id} className="space-y-1">
                <label className="text-sm font-bold text-slate-700">{f.label}</label>
                {f.type === FieldType.IMAGE ? (
                  <input type="file" accept="image/*" onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = r => setPreviews(p => ({ ...p, [f.id]: r.target?.result as string }));
                      reader.readAsDataURL(file);
                    }
                  }} className="w-full" />
                ) : (
                  <input type={f.type === FieldType.NUMBER ? 'number' : 'text'} name={f.id} className="w-full p-2 border rounded-lg text-black" />
                )}
              </div>
            ))}
            <button type="button" onClick={generatePDF} disabled={isGenerating} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold flex items-center justify-center gap-2">
              {isGenerating ? <Loader2 className="animate-spin" /> : <ExternalLink size={20} />}
              Open PDF
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const CodeGenerator: React.FC<{ isOpen: boolean; onClose: () => void; config: FormConfig }> = ({ isOpen, onClose, config }) => {
  const [tab, setTab] = useState<'gs' | 'html'>('gs');
  if (!isOpen) return null;
  const gsCode = `function doGet() { return HtmlService.createTemplateFromFile('index').evaluate().setTitle('${config.title}'); }`;
  const htmlCode = `<!DOCTYPE html><html lang="th"><head><script src="https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/pdfmake.min.js"></script></head><body><h1>${config.title}</h1><button id="pdf">Download PDF</button></body></html>`;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-2xl font-black">Export Code</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>
        <div className="flex bg-slate-100 p-2 m-6 rounded-xl">
           <button onClick={() => setTab('gs')} className={`flex-1 py-2 rounded-lg font-bold ${tab === 'gs' ? 'bg-white shadow' : ''}`}>Code.gs</button>
           <button onClick={() => setTab('html')} className={`flex-1 py-2 rounded-lg font-bold ${tab === 'html' ? 'bg-white shadow' : ''}`}>index.html</button>
        </div>
        <pre className="flex-1 bg-slate-900 text-indigo-100 p-8 overflow-auto text-sm m-6 mt-0 rounded-2xl">
          <code>{tab === 'gs' ? gsCode : htmlCode}</code>
        </pre>
      </div>
    </div>
  );
};

// --- MAIN APP ---

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<'form' | 'pdf'>('form');
  const [formConfig, setFormConfig] = useState<FormConfig>({
    title: 'แบบฟอร์มลงทะเบียนใหม่',
    description: 'กรุณากรอกข้อมูลเพื่อดำเนินการต่อ',
    targetFolderId: '',
    fields: [],
    pdfLayout: []
  });
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const isLayoutEmpty = formConfig.fields.length > 0 && formConfig.pdfLayout.length === 0;

  const addField = (type: FieldType) => {
    const newField: FormField = { id: `f_${Date.now()}`, type, ...FIELD_TEMPLATES[type] };
    setFormConfig(p => ({ ...p, fields: [...p.fields, newField] }));
    setSelectedFieldId(newField.id);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-white">
      <header className="bg-white border-b px-6 py-3 flex items-center justify-between shadow-sm z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg text-white"><Layout size={20} /></div>
            <h1 className="text-lg font-bold">Thai Form Builder</h1>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setActiveMode('form')} className={`px-4 py-1.5 rounded-lg text-sm font-bold ${activeMode === 'form' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>1. Form</button>
            <button onClick={() => setActiveMode('pdf')} className={`px-4 py-1.5 rounded-lg text-sm font-bold relative ${activeMode === 'pdf' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>
              2. PDF Layout
              {isLayoutEmpty && activeMode === 'form' && <span className="absolute -top-1 -right-1 flex h-3 w-3"><span className="animate-ping absolute h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative h-3 w-3 rounded-full bg-red-500"></span></span>}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => isLayoutEmpty ? (setActiveMode('pdf'), alert("ออกแบบ PDF ก่อน!")) : setIsPreviewOpen(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm text-slate-600 hover:bg-slate-100"><Eye size={18} /> Preview</button>
          <button onClick={() => isLayoutEmpty ? (setActiveMode('pdf'), alert("ออกแบบ PDF ก่อน!")) : setIsExportOpen(true)} className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg hover:bg-indigo-700"><Code size={18} /> Get Code</button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {activeMode === 'form' ? (
          <>
            <aside className="w-64 bg-white border-r p-4 overflow-y-auto custom-scrollbar">
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Elements</h2>
              <div className="space-y-2">
                {Object.values(FieldType).map(t => (
                  <button key={t} onClick={() => addField(t as FieldType)} className="w-full flex items-center gap-3 p-3 text-slate-700 bg-slate-50 border rounded-xl hover:border-indigo-400 text-sm font-bold group">
                    <span className="text-slate-400 group-hover:text-indigo-500"><Plus size={16} /></span> {FIELD_TEMPLATES[t as FieldType].label}
                  </button>
                ))}
              </div>
            </aside>
            <section className="flex-1 overflow-y-auto p-12 bg-slate-50/30">
              <div className="max-w-2xl mx-auto bg-white p-12 rounded-[2rem] border shadow-sm">
                <input value={formConfig.title} onChange={e => setFormConfig({...formConfig, title: e.target.value})} className="text-4xl font-black w-full border-none focus:ring-0 text-slate-900 text-black" />
                <textarea value={formConfig.description} onChange={e => setFormConfig({...formConfig, description: e.target.value})} className="text-slate-500 w-full border-none focus:ring-0 text-black h-12" />
                <div className="mt-8 space-y-4">
                  {formConfig.fields.map((f, i) => (
                    <div key={f.id} onClick={() => setSelectedFieldId(f.id)} className={`p-6 rounded-2xl border flex gap-4 cursor-pointer ${selectedFieldId === f.id ? 'border-indigo-500 bg-indigo-50/10' : 'bg-white'}`}>
                      <GripVertical className="text-slate-300" />
                      <div className="flex-1">
                        <div className="flex justify-between font-bold mb-2"><span>{f.label}</span><button onClick={() => setFormConfig(pc => ({...pc, fields: pc.fields.filter(x => x.id !== f.id)}))}><Trash2 size={16} className="text-red-400" /></button></div>
                        <div className="h-10 border rounded-xl bg-slate-50 flex items-center px-4 text-xs italic text-slate-400">Preview: {f.type}</div>
                      </div>
                    </div>
                  ))}
                  {isLayoutEmpty && (
                    <button onClick={() => setActiveMode('pdf')} className="w-full py-6 mt-10 bg-indigo-50 border-2 border-dashed border-indigo-200 rounded-3xl text-indigo-600 flex flex-col items-center gap-2 hover:bg-indigo-100">
                      <FileCheck size={32} /><span className="font-black text-lg">Next Step: Design PDF Layout</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
            <aside className="w-80 bg-white border-l overflow-y-auto">
              {selectedFieldId ? <PropertiesPanel field={formConfig.fields.find(f => f.id === selectedFieldId)!} onUpdate={u => setFormConfig(p => ({...p, fields: p.fields.map(f => f.id === selectedFieldId ? {...f, ...u} : f)}))} /> : <div className="p-12 text-center text-slate-300 italic">Select field</div>}
            </aside>
          </>
        ) : (
          <PDFDesigner config={formConfig} onLayoutUpdate={l => setFormConfig(p => ({...p, pdfLayout: l}))} />
        )}
      </main>

      <PreviewModal isOpen={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} config={formConfig} />
      <CodeGenerator isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} config={formConfig} />
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<React.StrictMode><App /></React.StrictMode>);
