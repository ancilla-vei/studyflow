import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { 
  FileText, 
  Link2, 
  Paperclip, 
  Plus, 
  Trash2, 
  Eye, 
  Tags, 
  BookOpen, 
  X, 
  ChevronRight, 
  Info,
  ExternalLink,
  Check,
  FileCheck,
  Trash
} from 'lucide-react';

export const Notes: React.FC = () => {
  const { showToast } = useAuth();
  const { theme } = useTheme();

  const [notes, setNotes] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [link, setLink] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('General');
  const [tagsInput, setTagsInput] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  // Form error state
  const [errors, setErrors] = useState<{
    title?: string;
    content?: string;
    link?: string;
  }>({});

  const validateNoteField = (name: string, val: string) => {
    const errorMap = { ...errors };
    if (name === 'title') {
      if (!val.trim()) {
        errorMap.title = 'Title is required.';
      } else if (val.trim().length < 3) {
        errorMap.title = 'Title must be at least 3 characters.';
      } else {
        delete errorMap.title;
      }
    }
    if (name === 'content') {
      if (!val.trim()) {
        errorMap.content = 'Written content is required.';
      } else if (val.trim().length < 5) {
        errorMap.content = 'Write at least a sentence as content.';
      } else {
        delete errorMap.content;
      }
    }
    if (name === 'link') {
      if (val.trim() && !val.trim().startsWith('http://') && !val.trim().startsWith('https://')) {
        errorMap.link = 'Resource connection bookmark must start with http:// or https://';
      } else {
        delete errorMap.link;
      }
    }
    setErrors(errorMap);
  };

  // Active readers / views modal
  const [pdfViewerUrl, setPdfViewerUrl] = useState<string | null>(null);
  const [viewNoteDetails, setViewNoteDetails] = useState<any | null>(null);
  
  // Create / submittig states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchNotesAndSubjects = async () => {
    try {
      setLoading(true);
      const [notesRes, subsRes] = await Promise.all([
        api.get('/notes'),
        api.get('/subjects')
      ]);

      setNotes(notesRes.data);
      setSubjects(subsRes.data);
    } catch (err) {
      console.error('Fetch notes error:', err);
      showToast('Could not fetch study notes.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotesAndSubjects();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type !== 'application/pdf') {
        showToast('StudyFlow only accepts PDF file uploads.', 'error');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit check
        showToast('PDF file size exceeds 10MB threshold.', 'error');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      setPdfFile(file);
      showToast('PDF successfully queued for sync!', 'success');
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors: any = {};
    if (!title.trim()) {
      validationErrors.title = 'Title is required.';
    } else if (title.trim().length < 3) {
      validationErrors.title = 'Title must be at least 3 characters.';
    }

    if (!content.trim()) {
      validationErrors.content = 'Written content is required.';
    } else if (content.trim().length < 5) {
      validationErrors.content = 'Write at least a sentence as content.';
    }

    if (link.trim() && !link.trim().startsWith('http://') && !link.trim().startsWith('https://')) {
      validationErrors.link = 'Resource connection bookmark must start with http:// or https://';
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast('Please correct validation errors on the note form.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      // Build multiparts/form-data payload
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('content', content.trim());
      formData.append('link', link.trim());
      formData.append('linkTitle', linkTitle.trim() || 'Resource Link');
      formData.append('subject', selectedSubject);

      // Parse tags
      const splitTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      formData.append('tags', JSON.stringify(splitTags));

      if (pdfFile) {
        formData.append('pdfFile', pdfFile);
      }

      const res = await api.post('/notes', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setNotes((prev) => [res.data, ...prev]);
      showToast(`Note "${title}" cataloged successfully!`, 'success');

      // Clear form values
      setTitle('');
      setContent('');
      setLink('');
      setLinkTitle('');
      setTagsInput('');
      setPdfFile(null);
      setErrors({});
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err: any) {
      console.error('Save note error:', err);
      showToast(err.response?.data?.message || 'Failed to create note record.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteNote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering card read modal
    try {
      await api.delete(`/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n.id !== id && n._id !== id));
      showToast('Note deleted from database.', 'success');
      if (viewNoteDetails?.id === id || viewNoteDetails?._id === id) {
        setViewNoteDetails(null);
      }
    } catch (err) {
      console.error('Delete note failure:', err);
      showToast('Could not delete study entry.', 'error');
    }
  };

  return (
    <Layout title="3-in-1 Study Hub Notebook">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 animate-in fade-in zoom-in duration-300">
        
        {/* Left column: 3-in-1 Note creation form (takes 5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 glow-purple"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
            }}
          >
            <div className="mb-4">
              <h3 className="font-display text-base font-bold text-white light:text-zinc-950">Add Multi-Resource Note</h3>
              <p className="text-xs text-zinc-500">Log text, attach resource bookmarks, and upload slides.</p>
            </div>

            <form onSubmit={handleCreateNote} className="space-y-4">
              
              {/* Title focus */}
              <div className="space-y-1">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    validateNoteField('title', e.target.value);
                  }}
                  placeholder="Note Title (e.g. Mitosis Cycle)"
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.title ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-3.5 py-2.5 text-xs text-zinc-100 light:text-zinc-950 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
                {errors.title && (
                  <p className="text-[10px] text-red-500 font-medium pl-1">{errors.title}</p>
                )}
              </div>

              {/* Note Content Text Area */}
              <div className="space-y-1">
                <textarea
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    validateNoteField('content', e.target.value);
                  }}
                  placeholder="Write your study notes elaborately..."
                  rows={6}
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.content ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-3.5 py-2.5 text-xs text-zinc-100 light:text-zinc-950 placeholder-zinc-500 focus:outline-hidden leading-relaxed font-sans transition-colors`}
                />
                {errors.content && (
                  <p className="text-[10px] text-red-500 font-medium pl-1">{errors.content}</p>
                )}
              </div>

              {/* Subject Dropdown Select */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full rounded-xl bg-white/4 light:bg-zinc-55 border border-white/5 light:border-zinc-200 px-3 py-2 text-xs text-zinc-300 light:text-zinc-900 focus:outline-hidden"
                  >
                    <option value="General" className="bg-[#0f0b1a] text-zinc-300">General Study</option>
                    {subjects.map((sub: any) => (
                      <option 
                        key={sub.id || sub._id} 
                        value={sub.title} 
                        className="bg-[#0f0b1a] text-zinc-300"
                      >
                        {sub.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tag input comma separated */}
                <div className="space-y-1">
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Tags (comma split)"
                    className="w-full rounded-xl bg-white/4 light:bg-zinc-55 border border-white/5 light:border-zinc-200 px-3 py-2 text-xs text-zinc-100 light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* URL resource section */}
              <div className="rounded-xl border border-white/4 bg-white/1 p-4 space-y-3.5 light:bg-zinc-50 light:border-zinc-200">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 flex items-center gap-1">
                  <Link2 className="h-3.5 w-3.5 text-violet-400" />
                  Attach Learning Resource (Optional)
                </span>
                
                <div className="grid grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Link Title (e.g. YouTube)"
                    className="rounded-lg bg-zinc-950/40 light:bg-white border border-white/5 light:border-zinc-200 px-3 py-2 text-[11px] text-zinc-200 light:text-zinc-900 placeholder-zinc-650 focus:outline-hidden"
                  />
                  <input
                    type="url"
                    value={link}
                    onChange={(e) => {
                      setLink(e.target.value);
                      validateNoteField('link', e.target.value);
                    }}
                    placeholder="https://example.com"
                    className={`rounded-lg bg-zinc-950/40 light:bg-white border ${
                      errors.link ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                    } px-3 py-2 text-[11px] text-zinc-200 light:text-zinc-900 placeholder-zinc-650 focus:outline-hidden transition-colors`}
                  />
                </div>
                {errors.link && (
                  <p className="text-[10px] text-red-500 font-medium pl-1 mt-1">{errors.link}</p>
                )}
              </div>

              {/* PDF Document upload section */}
              <div className="rounded-xl border border-white/4 bg-white/1 p-4 space-y-3 light:bg-zinc-50 light:border-zinc-200">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-cyan-400" />
                  Upload PDF slides (Optional)
                </span>

                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-lg bg-cyan-700/20 text-cyan-300 border border-cyan-500/20 px-4 py-2 text-xs font-semibold hover:bg-cyan-700/30 transition-colors cursor-pointer"
                  >
                    Select PDF document
                  </button>
                  <span className="text-[10px] text-zinc-500 truncate max-w-44 leading-none">
                    {pdfFile ? pdfFile.name : 'No PDF attached (Max 10MB)'}
                  </span>
                </div>
              </div>

              {/* Submit trigger button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-3 text-xs transition-transform active:scale-98 disabled:opacity-50 cursor-pointer shadow-lg shadow-violet-500/10"
              >
                {isSubmitting ? (
                  <div className="h-4.5 w-4.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Save study note
                  </>
                )}
              </button>

            </form>
          </div>
        </div>

        {/* Right column: Notes grid canvas view (takes 7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-white light:text-zinc-950 uppercase tracking-wider">
              Study records ({notes.length})
            </h3>
          </div>

          {loading ? (
            <div className="py-20 flex justify-center">
              <div className="flex flex-col items-center gap-3 animate-pulse">
                <FileText className="h-8 w-8 text-violet-500 animate-spin" />
                <p className="text-xs font-mono text-zinc-500">Interrogating note records...</p>
              </div>
            </div>
          ) : notes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/5 py-16 text-center block space-y-4 max-w-lg mx-auto">
              <FileText className="h-10 w-10 text-zinc-650 mx-auto" />
              <div>
                <h4 className="font-display text-sm font-semibold text-white light:text-zinc-800">Your Study folder is empty</h4>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto text-center leading-relaxed">
                  Start drafting notes, attach website references, and drop lecture books into the console.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {notes.map((note) => {
                const noteId = note.id || note._id;

                return (
                  <div
                    key={noteId}
                    onClick={() => setViewNoteDetails(note)}
                    className="rounded-xl border border-white/5 bg-[#0f0b1a]/60 p-5 flex flex-col justify-between hover:border-violet-500/20 hover:bg-[#0f0b1a]/80 transition-all cursor-pointer glow-purple shrink-0 h-56 group relative"
                    style={{ 
                      backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
                      borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
                    }}
                  >
                    {/* Note body preview snippet */}
                    <div className="space-y-3.5 overflow-hidden">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1 flex-1 min-w-0">
                          <span className="inline-block text-[9px] font-mono font-bold bg-violet-950/40 text-violet-400 border border-violet-500/10 px-1.5 py-0.5 rounded uppercase leading-none">
                            {note.subject || 'General'}
                          </span>
                          <h4 className="font-display font-semibold text-sm text-zinc-200 light:text-zinc-900 group-hover:text-violet-400 transition-colors truncate">
                            {note.title}
                          </h4>
                        </div>

                        {/* Quick Trash */}
                        <button
                          onClick={(e) => handleDeleteNote(noteId, e)}
                          className="text-zinc-500 hover:text-rose-400 rounded p-1 hover:bg-white/3 cursor-pointer shrink-0"
                          title="Trash Note Record"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-[11px] text-zinc-500 light:text-zinc-600 line-clamp-3 leading-relaxed">
                        {note.content}
                      </p>
                    </div>

                    {/* Resources indications footer bar */}
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/3 light:border-zinc-200">
                      {/* Attached PDF indicator chip */}
                      {note.pdfFile && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Avoid note detail triggering
                            setPdfViewerUrl(`/uploads/${note.pdfFile}`);
                          }}
                          className="flex items-center gap-1 text-[10px] font-semibold text-cyan-300 bg-cyan-950/40 border border-cyan-500/20 px-2 py-0.5 rounded-md hover:bg-cyan-900/40 transition"
                        >
                          <Paperclip className="h-3 w-3 text-cyan-400 shrink-0" />
                          View PDF
                        </button>
                      )}

                      {/* Attached URL indicator chip */}
                      {note.link && (
                        <a
                          href={note.link}
                          target="_blank"
                          rel="noreferrer referrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 text-[10px] font-semibold text-violet-300 bg-violet-950/40 border border-violet-500/10 px-2 py-0.5 rounded-md hover:bg-violet-900/40 transition"
                        >
                          <Link2 className="h-3 w-3 text-violet-400 shrink-0" />
                          <span className="truncate max-w-28">{note.linkTitle || 'Resource'}</span>
                        </a>
                      )}

                      {/* Displaying tags */}
                      {note.tags && note.tags.slice(0, 2).map((tg: string, i: number) => (
                        <span 
                          key={i} 
                          className="text-[9px] font-mono text-zinc-500 bg-zinc-800/30 light:bg-zinc-100 px-1.5 py-0.5 rounded"
                        >
                          #{tg}
                        </span>
                      ))}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Note Detailed Reads Modal Overlay */}
      {viewNoteDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div 
            className="glass-card w-full max-w-2xl rounded-2xl border p-6 shadow-2xl animate-in fade-in zoom-in duration-200"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : '#0e0a19',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.1)'
            }}
          >
            <div className="flex items-start justify-between border-b border-white/5 light:border-zinc-200 pb-3 mb-5">
              <div className="space-y-1">
                <span className="inline-block text-[10px] font-mono font-bold bg-violet-950/40 text-violet-400 border border-violet-500/10 px-2 py-0.5 rounded-md uppercase">
                  {viewNoteDetails.subject || 'General'}
                </span>
                <h3 className="font-display text-base font-bold text-white light:text-zinc-950">
                  {viewNoteDetails.title}
                </h3>
              </div>
              <button
                onClick={() => setViewNoteDetails(null)}
                className="rounded-lg p-1 hover:bg-white/5 text-zinc-400 hover:text-white close-btn"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Note Written Contents */}
            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
              <p className="text-zinc-300 light:text-zinc-850 text-xs font-sans whitespace-pre-wrap leading-relaxed">
                {viewNoteDetails.content}
              </p>

              {/* Tags panel detail lists */}
              {viewNoteDetails.tags && viewNoteDetails.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-4">
                  <Tags className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                  {viewNoteDetails.tags.map((tg: string, i: number) => (
                    <span key={i} className="text-[10px] font-mono text-zinc-400 bg-white/2 light:bg-zinc-100 px-2 py-0.5 border border-white/3 light:border-zinc-200 rounded">
                      #{tg}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Action attachments links */}
            {(viewNoteDetails.link || viewNoteDetails.pdfFile) && (
              <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-white/5 light:border-zinc-200 mt-6 md:gap-2">
                {viewNoteDetails.link && (
                  <a
                    href={viewNoteDetails.link}
                    target="_blank"
                    rel="noreferrer referrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/10 hover:bg-violet-500/15 px-4.5 py-2.5 text-xs font-semibold text-violet-300 cursor-pointer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Resource URL
                  </a>
                )}

                {viewNoteDetails.pdfFile && (
                  <button
                    onClick={() => {
                      setPdfViewerUrl(`/uploads/${viewNoteDetails.pdfFile}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/15 px-4.5 py-2.5 text-xs font-semibold text-cyan-300 cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    View Attached PDF
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PDF View Modal Toolsheets */}
      {pdfViewerUrl && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl flex items-center justify-between mb-3 text-white">
            <span className="text-xs font-mono font-semibold text-zinc-400 flex items-center gap-1.5">
              <FileCheck className="h-4 w-4 text-cyan-400" />
              Lectures PDF Book Viewer
            </span>
            <button
              onClick={() => setPdfViewerUrl(null)}
              className="rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 p-2 text-zinc-300 hover:text-white font-semibold flex items-center gap-1.5 text-xs cursor-pointer"
            >
              <X className="h-4 w-4" />
              Close Document
            </button>
          </div>

          <div className="w-full max-w-4xl h-[80vh] rounded-2xl bg-zinc-950 overflow-hidden border border-white/10 shadow-2xl relative">
            <iframe 
              src={pdfViewerUrl} 
              className="w-full h-full border-0 rounded-2xl" 
              title="StudyFlow Lecture Viewer"
            />
          </div>
        </div>
      )}

    </Layout>
  );
};
export default Notes;
