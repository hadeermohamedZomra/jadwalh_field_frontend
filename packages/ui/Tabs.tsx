import { useState, type ReactNode } from 'react'

/** A single tab entry with a header label and its associated content. */
export interface TabItem {
  /** Text displayed in the tab button. Must be unique within the tab list. */
  label: string
  /** Content rendered in the panel when this tab is active. */
  content: ReactNode
}

/**
 * Props for the `Tabs` component.
 *
 * The component can operate in two modes:
 * - **Uncontrolled** (default): omit `activeTab` and `onTabChange`; the component
 *   manages the active index internally.
 * - **Controlled**: supply both `activeTab` and `onTabChange` to drive the active
 *   tab from the parent.
 */
export interface TabsProps {
  /** Ordered list of tabs. Each item provides the button label and panel content. */
  tabs: TabItem[]
  /**
   * Index of the currently active tab. When provided the component becomes
   * controlled and will not update its own internal state.
   */
  activeTab?: number
  /** Called with the new index whenever the user clicks a tab button. */
  onTabChange?: (index: number) => void
}

export function Tabs({ tabs, activeTab: controlledTab, onTabChange }: TabsProps) {
  const [internalTab, setInternalTab] = useState(0)

  const isControlled = controlledTab !== undefined
  const activeTab = isControlled ? controlledTab : internalTab

  function handleTabChange(index: number) {
    if (!isControlled) setInternalTab(index)
    onTabChange?.(index)
  }

  return (
      <div className="w-full min-w-0 bg-white rounded-lg border-[0.5px] border-[#3C3C434A]/29 overflow-hidden">
          <div className="flex h-12 min-w-0 items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain border-b-[0.5px] border-[#3C3C434A]/29 bg-[#F9FAFB] px-4 [-webkit-overflow-scrolling:touch]">
              {tabs.map((tab, i) => (
                  <button
                      key={tab.label}
                      type="button"
                      onClick={() => handleTabChange(i)}
                      className={`shrink-0 px-0 h-full inline-flex items-center me-6 last:me-0 text-sm font-medium border-b-2 -mb-px transition-colors bg-transparent cursor-pointer border-x-0 border-t-0 ${
                          activeTab === i
                              ? "border-b-[#4F46E5] text-[#4F46E5]"
                              : "border-b-transparent text-muted hover:text-foreground"
                      }`}
                  >
                      {tab.label}
                  </button>
              ))}
          </div>
          <div className="p-3">{tabs[activeTab]?.content}</div>
      </div>
  );
}
