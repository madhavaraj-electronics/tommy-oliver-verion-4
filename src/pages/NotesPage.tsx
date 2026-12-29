import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  FileText,
  FolderKanban,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { NoteModal } from '@/components/notes/NoteModal';
import { useWorkspace } from '@/context/WorkspaceContext';
import { useProjects } from '@/context/ProjectsContext';
import { formatNoteTimestamp, getNoteCategoryTone } from '@/lib/notes';
import type { Note, NoteInput } from '@/types';

type SortOption = 'updated' | 'created' | 'title';

export function NotesPage() {
  const { notes, notesLoading, notesError, createNote, updateNote, togglePinNote, deleteNote } =
    useWorkspace();
  const { projects } = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialProjectParam = searchParams.get('project') ?? 'all';
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState(initialProjectParam);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const projectMap = useMemo(() => {
    const map = new Map<string, (typeof projects)[number]>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => set.add(n.category || n.tag || 'General'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const linkedCount = useMemo(
    () => notes.filter((n) => n.projectId && projectMap.has(n.projectId)).length,
    [notes, projectMap]
  );

  const pinnedCount = useMemo(() => notes.filter((n) => n.pinned).length, [notes]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = notes.filter((note) => {
      const cat = note.category || note.tag || 'General';
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (pinnedOnly && !note.pinned) return false;

      if (projectFilter === 'linked') {
        if (!note.projectId || !projectMap.has(note.projectId)) return false;
      } else if (projectFilter === 'standalone') {
        if (note.projectId && projectMap.has(note.projectId)) return false;
      } else if (projectFilter !== 'all') {
        if (note.projectId !== projectFilter) return false;
      }

      if (!q) return true;
      const linkedProjectName = note.projectId ? projectMap.get(note.projectId)?.name ?? '' : '';
      return (
        note.title.toLowerCase().includes(q) ||
        note.body.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        linkedProjectName.toLowerCase().includes(q) ||
        (note.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'created') {
        return (
          new Date(b.createdAt || b.updatedAt).getTime() -
          new Date(a.createdAt || a.updatedAt).getTime()
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [notes, query, categoryFilter, projectFilter, pinnedOnly, sortBy, projectMap]);

  const handleProjectFilterChange = (value: string) => {
    setProjectFilter(value);
    if (value !== 'all' && value !== 'linked' && value !== 'standalone') {
      setSearchParams({ project: value }, { replace: true });
    } else if (searchParams.has('project')) {
      searchParams.delete('project');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('all');
    setPinnedOnly(false);
    handleProjectFilterChange('all');
  };

  const hasActiveFilters =
    query.trim().length > 0 || categoryFilter !== 'all' || projectFilter !== 'all' || pinnedOnly;

  const openNewNote = () => {
    setEditingNote(null);
    setModalOpen(true);
  };

  const openEditNote = (note: Note) => {
    setEditingNote(note);
    setModalOpen(true);
  };

  const handleSave = async (input: NoteInput, existingId?: string) => {
    setActionError(null);
    if (existingId) {
      await updateNote(existingId, input);
    } else {
      await createNote(input);
    }
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    try {
      await deleteNote(id);
      setPendingDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete note.');
    }
  };

  const handleTogglePin = async (id: string) => {
    setActionError(null);
    try {
      await togglePinNote(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update pin state.');
    }
  };

  const defaultProjectId =
    projectFilter !== 'all' && projectFilter !== 'linked' && projectFilter !== 'standalone'
      ? projectFilter
      : '';

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Notes & Knowledge"
        subtitle={`${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · ${linkedCount} linked to projects · ${pinnedCount} pinned`}
        actions={
          <button
            type="button"
            onClick={openNewNote}
            className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
          >
            <Plus size={16} />
            New note
          </button>
        }
      />

      {(notesError || actionError) && (
        <div className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {actionError || notesError}
        </div>
      )}

      {/* Search & filters */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="relative flex-1 xl:max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, content, tags, or projects…"
              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 pl-10 pr-9 text-sm text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-faint hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-white/[0.08] bg-navy-surface/80 px-3 py-2 text-xs text-ink focus:border-accent/40 focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={projectFilter}
              onChange={(e) => handleProjectFilterChange(e.target.value)}
              aria-label="Filter by project"
              className="rounded-xl border border-white/[0.08] bg-navy-surface/80 px-3 py-2 text-xs text-ink focus:border-accent/40 focus:outline-none"
            >
              <option value="all">All notes</option>
              <option value="linked">Project-linked ({linkedCount})</option>
              <option value="standalone">Standalone</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  Project: {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPinnedOnly((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                pinnedOnly
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-white/[0.08] bg-navy-surface/80 text-ink-muted hover:text-ink'
              }`}
            >
              <Pin size={13} />
              Pinned
            </button>

            <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-navy-surface/80 px-3 py-2 text-xs text-ink-muted">
              <ArrowUpDown size={13} className="text-ink-faint" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort notes"
                className="bg-transparent text-xs text-ink focus:outline-none"
              >
                <option value="updated" className="bg-navy-surface">
                  Recently updated
                </option>
                <option value="created" className="bg-navy-surface">
                  Newest created
                </option>
                <option value="title" className="bg-navy-surface">
                  Title A–Z
                </option>
              </select>
            </div>
          </div>
        </div>

        {categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                categoryFilter === 'all'
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-white/[0.08] bg-white/[0.03] text-ink-muted hover:text-ink'
              }`}
            >
              All ({notes.length})
            </button>
            {categories.map((cat) => {
              const count = notes.filter((n) => (n.category || n.tag || 'General') === cat).length;
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(active ? 'all' : cat)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-accent/40 bg-accent/15 text-accent'
                      : 'border-white/[0.08] bg-white/[0.03] text-ink-muted hover:text-ink'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-1 text-xs font-medium text-accent hover:opacity-80"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {notesLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="h-52 animate-pulse p-6">
              <div className="h-5 w-24 rounded-full bg-white/[0.06]" />
              <div className="mt-4 h-5 w-3/4 rounded bg-white/[0.06]" />
              <div className="mt-3 h-3.5 w-full rounded bg-white/[0.05]" />
              <div className="mt-2 h-3.5 w-5/6 rounded bg-white/[0.05]" />
            </Card>
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={hasActiveFilters ? FileText : NotebookPen}
          title={hasActiveFilters ? 'No matching notes' : 'Start your knowledge base'}
          description={
            hasActiveFilters
              ? 'No notes match your active search or filters. Try adjusting them or create a new note.'
              : 'Create notes, technical specs, meeting summaries, and documentation linked directly to your projects.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-white/[0.12] px-4 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={openNewNote}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110"
              >
                <Plus size={16} />
                New note
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => {
            const cat = note.category || note.tag || 'General';
            const linkedProject = note.projectId ? projectMap.get(note.projectId) : undefined;
            const excerpt = note.body.trim();
            const isConfirming = pendingDeleteId === note.id;

            return (
              <Card
                key={note.id}
                className="group flex flex-col p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/30"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={getNoteCategoryTone(cat)}>{cat}</Badge>
                    {note.pinned && (
                      <span
                        title="Pinned note"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-accent"
                      >
                        <Pin size={11} />
                        Pinned
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleTogglePin(note.id)}
                      aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                      title={note.pinned ? 'Unpin note' : 'Pin note'}
                      className={`rounded-lg p-1.5 transition-colors ${
                        note.pinned
                          ? 'text-accent hover:bg-accent/15'
                          : 'text-ink-faint hover:bg-white/[0.08] hover:text-ink'
                      }`}
                    >
                      <Pin size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(isConfirming ? null : note.id)}
                      aria-label="Delete note"
                      title="Delete note"
                      className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-red-400/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEditNote(note)}
                  className="mt-3.5 flex flex-1 flex-col text-left focus:outline-none"
                >
                  <h3 className="font-display text-base font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
                    {note.title}
                  </h3>

                  {linkedProject && (
                    <div className="mt-2 inline-flex w-fit max-w-full items-center gap-1.5 rounded-lg border border-white/[0.08] bg-navy-deep/70 px-2.5 py-1 text-xs text-ink-muted">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: linkedProject.color }}
                      />
                      <FolderKanban size={11} className="shrink-0 text-ink-faint" />
                      <span className="truncate">{linkedProject.name}</span>
                    </div>
                  )}

                  <p className="mt-2.5 line-clamp-4 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">
                    {excerpt || 'Empty note — click to start writing.'}
                  </p>
                </button>

                {note.tags && note.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {note.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[11px] text-ink-faint"
                      >
                        #{tag}
                      </span>
                    ))}
                    {note.tags.length > 4 && (
                      <span className="text-[11px] text-ink-faint">+{note.tags.length - 4}</span>
                    )}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-xs">
                  {isConfirming ? (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-red-300">Delete note?</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDelete(note.id)}
                          className="rounded-lg bg-red-500/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-500"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="text-[11px] text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="text-ink-faint">{formatNoteTimestamp(note.updatedAt)}</span>
                      <button
                        type="button"
                        onClick={() => openEditNote(note)}
                        className="font-medium text-accent transition-opacity hover:opacity-80"
                      >
                        Open note
                      </button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <NoteModal
        open={modalOpen}
        note={editingNote}
        projects={projects}
        defaultProjectId={defaultProjectId}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
