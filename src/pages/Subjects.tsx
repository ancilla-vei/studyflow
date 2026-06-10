import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  Check, 
  Timer, 
  BarChart, 
  ChevronRight, 
  GraduationCap, 
  FolderClosed,
  MoreVertical,
  Sliders,
  AlertTriangle,
  Award
} from 'lucide-react';

export const Subjects: React.FC = () => {
  const { showToast } = useAuth();
  const { theme } = useTheme();

  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Controls
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalAction, setModalAction] = useState<'create' | 'edit'>('create');
  
  // Field values
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [targetHours, setTargetHours] = useState(10);
  const [completedHours, setCompletedHours] = useState(0);
  const [selectedColor, setSelectedColor] = useState('#8B5CF6');

  // Form errors validation
  const [errors, setErrors] = useState<{
    title?: string;
    targetHours?: string;
    completedHours?: string;
  }>({});

  const validateSubjectField = (name: string, val: any) => {
    const errorMap = { ...errors };
    if (name === 'title') {
      if (!val.trim()) {
        errorMap.title = 'Subject title is required.';
      } else {
        delete errorMap.title;
      }
    }
    if (name === 'targetHours') {
      const num = Number(val);
      if (isNaN(num) || num <= 0) {
        errorMap.targetHours = 'Goal hours must be a positive number.';
      } else if (num > 1500) {
        errorMap.targetHours = 'Keep target hours within reasonable threshold (max 1500).';
      } else {
        delete errorMap.targetHours;
      }
    }
    if (name === 'completedHours') {
      const num = Number(val);
      if (isNaN(num) || num < 0) {
        errorMap.completedHours = 'Completed hours cannot be negative.';
      } else if (num > targetHours) {
        errorMap.completedHours = 'Completed hours should not exceed target goal hours.';
      } else {
        delete errorMap.completedHours;
      }
    }
    setErrors(errorMap);
  };

  // Deletion tracking
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);

  // Available palette hues
  const COLOR_PALETTE = [
    '#8B5CF6', // Violet
    '#3B82F6', // Blue
    '#06B6D4', // Cyan
    '#10B981', // Emerald
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#EC4899', // Pink
    '#64748B', // Slate
  ];

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const res = await api.get('/subjects');
      setSubjects(res.data);
    } catch (err: any) {
      console.error('Fetch subjects error:', err);
      showToast('Error syncing courses with cloud server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const openAddModal = () => {
    setModalAction('create');
    setTitle('');
    setTargetHours(10);
    setCompletedHours(0);
    setSelectedColor('#8B5CF6');
    setErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (sub: any) => {
    setModalAction('edit');
    setSubjectId(sub.id || sub._id);
    setTitle(sub.title);
    setTargetHours(sub.targetHours);
    setCompletedHours(sub.completedHours);
    setSelectedColor(sub.color);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationMap: any = {};
    if (!title.trim()) {
      validationMap.title = 'Subject title is required.';
    }
    if (Number(targetHours) <= 0) {
      validationMap.targetHours = 'Goal hours must be greater than zero.';
    }
    if (Number(completedHours) < 0) {
      validationMap.completedHours = 'Completed hours cannot be negative.';
    } else if (Number(completedHours) > Number(targetHours)) {
      validationMap.completedHours = 'Completed hours cannot exceed target hours.';
    }

    if (Object.keys(validationMap).length > 0) {
      setErrors(validationMap);
      showToast('Please correct the validation errors on the form.', 'error');
      return;
    }

    try {
      if (modalAction === 'create') {
        const res = await api.post('/subjects', {
          title,
          color: selectedColor,
          targetHours,
          completedHours
        });
        setSubjects((prev) => [...prev, res.data]);
        showToast(`Subject "${title}" configured successfully!`, 'success');
      } else {
        const res = await api.put(`/subjects/${subjectId}`, {
          title,
          color: selectedColor,
          targetHours,
          completedHours
        });
        setSubjects((prev) => prev.map((s) => (s.id === subjectId || s._id === subjectId ? res.data : s)));
        showToast('Subject configurations successfully compiled.', 'success');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error saving subject:', err);
      showToast('Failed to write subject information.', 'error');
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      await api.delete(`/subjects/${id}`);
      setSubjects((prev) => prev.filter((s) => s.id !== id && s._id !== id));
      showToast('Subject deleted successfully.', 'success');
      setDeleteConfirmationId(null);
    } catch (err) {
      console.error('Subject delete failed:', err);
      showToast('Failed to delete course record.', 'error');
    }
  };

  return (
    <Layout title="Subject Board">
      <div className="space-y-6">
        
        {/* Board Header Actions */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-500">Add courses and track individual focal milestones</p>
          </div>
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white transition-all shadow-md cursor-pointer hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </div>

        {/* Subjects list render block */}
        {loading ? (
          <div className="py-24 flex justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 border-3 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
              <p className="text-xs font-mono text-zinc-500">Querying subject logs...</p>
            </div>
          </div>
        ) : subjects.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-white/5 py-16 text-center max-w-xl mx-auto block space-y-4">
            <FolderClosed className="h-10 w-10 text-zinc-650 mx-auto animate-pulse" />
            <div>
              <h3 className="font-display text-sm font-semibold text-white light:text-zinc-800">Your study board is silent</h3>
              <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto text-center leading-relaxed">
                Add modules like Computer Science, Organic Chemistry, or Advanced Algebra to partition your study stats.
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/20 px-4 py-2 text-xs font-semibold text-violet-300 cursor-pointer"
            >
              Add first course
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subjects.map((sub: any) => {
              const subId = sub.id || sub._id;
              const percent = Math.min(Math.round((sub.completedHours / (sub.targetHours || 1)) * 100), 100);

              const isConfirmingDelete = deleteConfirmationId === subId;

              return (
                <div 
                  key={subId}
                  className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 flex flex-col justify-between overflow-hidden group hover:border-[#ffffff10] transition-all duration-300 shadow-xl relative"
                  style={{ 
                    backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.65)',
                    borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
                  }}
                >
                  {/* Visual color slice stripe */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: sub.color }} />

                  {/* Top Header Card Info */}
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <h4 className="font-display text-[15px] font-bold text-white light:text-zinc-900 truncate leading-snug">
                          {sub.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <span 
                            className="inline-block h-3 w-3 rounded-full" 
                            style={{ backgroundColor: `${sub.color}25`, border: `2px solid ${sub.color}` }} 
                          />
                          <span className="text-[10px] font-mono text-zinc-500">
                            {percent}% milestones met
                          </span>
                        </div>
                      </div>

                      {/* Options Controls buttons */}
                      <div className="flex items-center gap-1.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(sub)}
                          className="p-1 px-1.5 rounded-lg border border-white/5 hover:border-violet-500/10 hover:bg-violet-500/10 text-zinc-400 hover:text-violet-400 transition-colors cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmationId(isConfirmingDelete ? null : subId)}
                          className="p-1 px-1.5 rounded-lg border border-white/5 hover:border-rose-500/15 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Hours counter HUD */}
                    <div className="grid grid-cols-2 gap-4 rounded-xl bg-zinc-950/20 light:bg-zinc-50 p-3 text-center border border-white/3 light:border-zinc-100">
                      <div>
                        <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-500 block">Completed</span>
                        <span className="font-mono text-sm font-bold text-white light:text-zinc-850">
                          {sub.completedHours}h
                        </span>
                      </div>
                      <div className="border-l border-white/3 light:border-zinc-250">
                        <span className="text-[9px] uppercase font-bold tracking-wider text-zinc-500 block">Goal Hours</span>
                        <span className="font-mono text-sm font-bold text-zinc-400">
                          {sub.targetHours}h
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar container */}
                    <div className="space-y-1.5 pt-1">
                      <div className="h-2 w-full bg-zinc-950/40 light:bg-zinc-150 rounded-full overflow-hidden border border-white/5 light:border-transparent">
                        <div 
                          className="h-full rounded-full transition-all duration-500" 
                          style={{ 
                            width: `${percent}%`, 
                            backgroundColor: sub.color,
                            boxShadow: `0 0 10px ${sub.color}30`
                          }} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Deletion protection sheet modal overlay */}
                  {isConfirmingDelete && (
                    <div className="absolute inset-0 bg-zinc-950/95 flex flex-col justify-center items-center text-center p-4 z-10 transition-opacity">
                      <AlertTriangle className="h-8 w-8 text-rose-500 animate-bounce mb-2" />
                      <p className="text-xs font-semibold text-zinc-200">Delete "{sub.title}"?</p>
                      <p className="text-[10px] text-zinc-500 mt-1 mb-4 leading-relaxed max-w-56">
                        Confirm deletion. Associated timer records remains but progress progress bar resets.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setDeleteConfirmationId(null)}
                          className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg border border-white/5 text-zinc-400 hover:bg-white/5 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleDeleteSubject(subId)}
                          className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

        {/* Modal Sheet for Creating/Editing Subject */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
            <div 
              className="glass-card w-full max-w-md rounded-2xl border p-6 shadow-2xl animate-in fade-in zoom-in duration-200"
              style={{ 
                backgroundColor: theme === 'light' ? '#ffffff' : '#0e0a19',
                borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.1)'
              }}
            >
              {/* Modal header details */}
              <div className="flex items-center justify-between border-b border-white/5 light:border-zinc-200 pb-3 mb-5">
                <h3 className="font-display text-sm font-bold text-white light:text-zinc-950 uppercase tracking-wider">
                  {modalAction === 'create' ? 'Add study stream' : 'Edit course parameters'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg p-1 hover:bg-white/5 text-zinc-400 hover:text-white"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSaveSubject} className="space-y-4">
                
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Subject Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      validateSubjectField('title', e.target.value);
                    }}
                    placeholder="e.g. Organic Chemistry, Real Estate Sales"
                    className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                      errors.title ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                    } px-3 py-2.5 text-xs text-white light:text-zinc-950 focus:outline-hidden transition-colors`}
                  />
                  {errors.title && (
                    <p className="text-[10px] text-red-500 font-medium mt-0.5">{errors.title}</p>
                  )}
                </div>

                {/* Grid Inputs for hours */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Completed Hours */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Completed (hrs)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={completedHours}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCompletedHours(val === '' ? 0 : Number(val));
                        validateSubjectField('completedHours', val);
                      }}
                      className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                        errors.completedHours ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                      } px-3 py-2 text-xs text-white light:text-zinc-950 focus:outline-hidden transition-colors`}
                    />
                    {errors.completedHours && (
                      <p className="text-[10px] text-red-500 font-medium mt-0.5">{errors.completedHours}</p>
                    )}
                  </div>

                  {/* Goal Hours */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Goal Target (hrs)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={targetHours}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTargetHours(val === '' ? 0 : Number(val));
                        validateSubjectField('targetHours', val);
                      }}
                      className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                        errors.targetHours ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                      } px-3 py-2 text-xs text-white light:text-zinc-950 focus:outline-hidden transition-colors`}
                    />
                    {errors.targetHours && (
                      <p className="text-[10px] text-red-500 font-medium mt-0.5">{errors.targetHours}</p>
                    )}
                  </div>
                </div>

                {/* Color selects */}
                <div className="space-y-2 pt-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Select Board Color Accent</label>
                  <div className="flex flex-wrap gap-2.5">
                    {COLOR_PALETTE.map((color) => {
                      const isSelected = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          className="h-7 w-7 rounded-lg transition-transform hover:scale-110 flex items-center justify-center cursor-pointer"
                          style={{ backgroundColor: color }}
                        >
                          {isSelected && <Check className="h-4.5 w-4.5 text-white drop-shadow-sm font-bold" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex items-center justify-end gap-3 pt-5 border-t border-white/5 light:border-zinc-200 mt-6 md:gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-white/5 light:border-zinc-200 text-zinc-400 px-4 py-2 text-xs font-semibold hover:bg-white/5 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-violet-600 hover:bg-violet-500 text-white px-5 py-2 text-xs font-semibold cursor-pointer shadow-lg shadow-violet-500/10"
                  >
                    {modalAction === 'create' ? 'Configure course' : 'Edit course'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
};
export default Subjects;
