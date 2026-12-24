import { FolderPlus, Layers, X } from 'lucide-react';

export interface ProjectTabSummary {
  id: string;
  title: string;
  objectCount: number;
}

export interface ProjectTabBarProps {
  tabs: readonly ProjectTabSummary[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCreateTab: () => void;
  onCloseTab: (id: string) => void;
}

export function ProjectTabBar({
  tabs,
  activeTabId,
  onSelectTab,
  onCreateTab,
  onCloseTab,
}: ProjectTabBarProps) {
  return (
    <div
      data-testid="project-tabs-bar"
      role="tablist"
      aria-label="3D Project Workspace Tabs"
      className="w-full bg-white/[0.015] border-b border-white/[0.07] px-3.5 py-2 flex items-center gap-2 overflow-x-auto dock-scroll select-none shrink-0"
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto dock-scroll">
        {tabs.map((tab) => {
          const active = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={active}
              data-testid={`project-tab-${tab.id}`}
              className={`group inline-flex items-center gap-2 h-7 px-2.5 rounded-lg text-[11.5px] font-medium leading-none border transition-colors shrink-0 cursor-pointer ${
                active
                  ? 'bg-sky-500/14 border-sky-400/35 text-slate-100'
                  : 'bg-white/[0.03] border-white/[0.07] text-slate-400 hover:text-slate-200 hover:bg-white/[0.06]'
              }`}
              onClick={() => onSelectTab(tab.id)}
            >
              <Layers
                className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`}
                aria-hidden="true"
              />
              <span className="max-w-[164px] truncate leading-none">{tab.title}</span>
              <span className="text-[10.5px] font-mono-tabular text-slate-400 leading-none">
                {tab.objectCount}
              </span>
              {tabs.length > 1 && (
                <button
                  type="button"
                  aria-label={`Close ${tab.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className="w-4 h-4 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        data-testid="new-project-tab-btn"
        onClick={onCreateTab}
        title="Create New Empty 3D Project Tab (No Preloaded Object)"
        className="inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-medium leading-none bg-white/[0.04] hover:bg-sky-500/15 border border-white/[0.09] hover:border-sky-400/40 text-slate-200 hover:text-sky-100 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
      >
        <FolderPlus className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span>New Tab</span>
      </button>
    </div>
  );
}
