import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CalendarClock,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { ProjectDetailModal } from '@/components/projects/ProjectDetailModal';
import { PRIORITY_BADGE, PRIORITY_OPTIONS, STATUS_BADGE } from '@/components/projects/projectMeta';
import { useProjects } from '@/context/ProjectsContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { formatDeadline, getDeadlineState } from '@/lib/projects';
import type { Project, ProjectInput, ProjectPriority, ProjectStatus } from '@/types';

const statusFilters: { key: ProjectStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'planning', label: 'Planning' },
  { key: 'paused', label: 'Paused' },
  { key: 'done', label: 'Done' },
];

type SortKey = 'newest' | 'deadline' | 'priority' | 'progress' | 'name';

export function ProjectsPage() {
  const { projects: rawProjects, loading, error, refresh, createProject, updateProject, deleteProject } =
    useProjects();
  const { tasks } = useWorkspace();

  const projects = useMemo(
    () =>
      rawProjects.map((p) => {
        const linked = tasks.filter((t) => t.projectId === p.id);
        return {
          ...p,
          taskCount: {
            done: linked.filter((t) => t.done).length,
            total: linked.length,
          },
        };
      }),
    [rawProjects, tasks]
  );

  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<ProjectPriority | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('newest');
  const [query, setQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const viewingProject = useMemo(
    () => projects.find((p) => p.id === viewingProjectId) ?? null,
    [projects, viewingProjectId]
  );

  const availableCategories = useMemo(() => {
    const unique = new Set(projects.map((p) => p.category || 'General'));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const search = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || p.priority === priorityFilter;
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
      const matchesQuery =
        !search ||
        p.name.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search);
      return matchesStatus && matchesPriority && matchesCategory && matchesQuery;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'deadline': {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        case 'priority':
          return PRIORITY_BADGE[b.priority].rank - PRIORITY_BADGE[a.priority].rank;
        case 'progress':
          return b.progress - a.progress;
        case 'name':
          return a.name.localeCompare(b.name);
        case 'newest':
        default:
          return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      }
    });
  }, [projects, statusFilter, priorityFilter, categoryFilter, query, sortBy]);

  const hasFilters =
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all' ||
    query.trim().length > 0;

  const clearFilters = () => {
    setStatusFilter('all');
    setPriorityFilter('all');
    setCategoryFilter('all');
    setQuery('');
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setActionError(null);
    setFormOpen(true);
  };

  const openEditModal = (project: Project) => {
    setOpenMenuId(null);
    setPendingDeleteId(null);
    setEditingProject(project);
    setActionError(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (input: ProjectInput) => {
    if (editingProject) {
      await updateProject(editingProject.id, input);
    } else {
      await createProject(input);
    }
  };

  const handleQuickDelete = async (id: string) => {
    setActionError(null);
    try {
      await deleteProject(id);
      setOpenMenuId(null);
      setPendingDeleteId(null);
      if (viewingProjectId === id) setViewingProjectId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete project.');
    }
  };

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const doneCount = projects.filter((p) => p.status === 'done').length;

  const selectClass =
    'rounded-xl border border-white/[0.08] bg-navy-deep px-3 py-2 text-xs text-ink-muted focus:border-accent/40 focus:outline-none';

  return (
    <div className="animate-fade-up" onClick={() => setOpenMenuId(null)}>
      <PageHeader
        title="Projects"
        subtitle={`${projects.length} projects · ${activeCount} active · ${doneCount} completed`}
        actions={
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openCreateModal();
            }}
            className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-navy-deep shadow-glow transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
          >
            <Plus size={16} />
            New project
          </button>
        }
      />

      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {statusFilters.map(({ key, label }) => {
              const count =
                key === 'all'
                  ? projects.length
                  : projects.filter((p) => p.status === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                    statusFilter === key
                      ? 'bg-accent/15 text-accent ring-1 ring-accent/40'
                      : 'text-ink-faint hover:bg-white/[0.05] hover:text-ink-muted'
                  }`}
                >
                  {label} <span className="ml-1 opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full xl:w-64">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, description, category"
              className="w-full rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-accent/40 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as ProjectPriority | 'all')}
            className={selectClass}
          >
            <option value="all">All priorities</option>
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label} priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={selectClass}
          >
            <option value="all">All categories</option>
            {availableCategories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown size={13} className="text-ink-faint" />
            <select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className={selectClass}
            >
              <option value="newest">Sort: Newest</option>
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
              <option value="progress">Sort: Progress</option>
              <option value="name">Sort: Name</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-accent transition-opacity hover:opacity-80"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {(error || actionError) && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          <span>{actionError || error}</span>
          {error && (
            <button
              type="button"
              onClick={() => void refresh()}
              className="flex items-center gap-1.5 rounded-lg border border-red-300/30 px-2.5 py-1 text-xs font-medium hover:bg-red-400/10"
            >
              <RefreshCw size={12} />
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((skeleton) => (
            <Card key={skeleton} className="p-6">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-xl bg-white/[0.08]" />
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded bg-white/[0.08]" />
                  <div className="h-3 w-16 animate-pulse rounded bg-white/[0.06]" />
                </div>
              </div>
              <div className="mt-5 h-10 w-full animate-pulse rounded bg-white/[0.06]" />
              <div className="mt-5 h-2 w-full animate-pulse rounded bg-white/[0.08]" />
            </Card>
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No projects match these filters' : 'No projects yet'}
          description={
            hasFilters
              ? 'Try adjusting your search or filter selections, or create a new project.'
              : 'Create your first project to track deadlines, priorities, categories, and progress.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-white/[0.12] px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:border-accent/40 hover:text-accent"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-navy-deep shadow-glow transition-all hover:brightness-110"
              >
                <Plus size={15} />
                Create project
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project, i) => {
            const statusMeta = STATUS_BADGE[project.status];
            const priorityMeta = PRIORITY_BADGE[project.priority];
            const deadlineState = getDeadlineState(project.dueDate, project.status);
            const isMenuOpen = openMenuId === project.id;
            const isPendingDelete = pendingDeleteId === project.id;

            return (
              <Card
                key={project.id}
                className={`animate-fade-up group relative flex min-w-0 flex-col p-5 sm:p-6 ${
                  isMenuOpen ? 'z-30' : 'z-0'
                }`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setViewingProjectId(project.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setViewingProjectId(project.id);
                    }
                  }}
                  style={{ animationDelay: `${i * 35}ms` }}
                  className="flex flex-1 cursor-pointer flex-col focus:outline-none"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-9 w-9 shrink-0 rounded-xl"
                        style={{
                          backgroundColor: `${project.color}22`,
                          border: `1px solid ${project.color}55`,
                        }}
                      />
                      <div className="min-w-0">
                        <h3 className="truncate font-display font-semibold text-ink transition-colors group-hover:text-accent">
                          {project.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          <Badge tone={priorityMeta.tone}>{priorityMeta.label}</Badge>
                        </div>
                      </div>
                    </div>

                    <div
                      className="relative shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`Actions for ${project.name}`}
                        onClick={() => {
                          setPendingDeleteId(null);
                          setOpenMenuId(isMenuOpen ? null : project.id);
                        }}
                        className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
                      >
                        <MoreHorizontal size={16} />
                      </button>

                      {isMenuOpen && (
                        <div className="absolute right-0 top-9 z-40 w-44 rounded-xl border border-white/[0.16] bg-[#101E30]/[0.98] p-2 shadow-[0_18px_48px_rgba(2,12,24,0.85)] backdrop-blur-xl">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setViewingProjectId(project.id);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-white/[0.08]"
                          >
                            <Eye size={14} className="text-ink-muted" />
                            View details
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:bg-white/[0.08]"
                          >
                            <Pencil size={14} className="text-ink-muted" />
                            Edit project
                          </button>
                          <div className="my-1 border-t border-white/[0.08]" />
                          {!isPendingDelete ? (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(project.id)}
                              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium text-red-300 transition-colors hover:bg-red-400/15"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleQuickDelete(project.id)}
                              className="flex w-full items-center gap-2.5 rounded-lg bg-red-500/90 px-3 py-2.5 text-left text-xs font-semibold text-white transition-colors hover:bg-red-500"
                            >
                              <Trash2 size={14} />
                              Confirm delete
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-muted">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-faint">
                    <Tag size={12} className="text-ink-faint" />
                    <span>{project.category}</span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="text-ink-faint">{project.progress}% complete</span>
                      <span
                        className={`flex items-center gap-1 ${
                          deadlineState === 'overdue'
                            ? 'text-red-300'
                            : deadlineState === 'soon'
                            ? 'text-amber-300'
                            : 'text-ink-faint'
                        }`}
                      >
                        <CalendarClock size={12} />
                        {formatDeadline(project.dueDate)}
                      </span>
                    </div>
                    <ProgressBar value={project.progress} color={project.color} />
                    <p className="mt-2 text-xs text-ink-faint">
                      {project.taskCount.done} of {project.taskCount.total} tasks done
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        initialProject={editingProject}
        availableCategories={availableCategories}
        onClose={() => {
          setFormOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <ProjectDetailModal
        project={viewingProject}
        onClose={() => setViewingProjectId(null)}
        onEdit={openEditModal}
        onDelete={handleQuickDelete}
        onQuickUpdate={async (id, input) => {
          await updateProject(id, input);
        }}
      />
    </div>
  );
}
