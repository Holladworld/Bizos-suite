/**
 * Tabs Component - Tab navigation with variants
 */

import React, { useState } from 'react';

const Tabs = ({
  tabs,
  defaultTab,
  onChange,
  className = '',
  variant = 'default',
  size = 'md',
  fullWidth = false,
  ...props
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    onChange?.(tabId);
  };

  const variants = {
    default: 'border-b border-neutral-200',
    pills: 'gap-2 bg-neutral-100 p-1 rounded-xl',
    underline: 'border-b-2 border-neutral-200',
    buttons: 'gap-2',
  };

  const tabStyles = {
    default: (isActive) => `
      px-4 py-2 text-sm font-semibold
      border-b-2 transition-colors
      ${isActive 
        ? 'border-brand text-brand' 
        : 'border-transparent text-muted hover:text-ink hover:border-neutral-300'
      }
    `,
    pills: (isActive) => `
      px-4 py-2 text-sm font-semibold rounded-lg transition-all
      ${isActive 
        ? 'bg-white text-ink shadow-sm' 
        : 'text-muted hover:text-ink'
      }
    `,
    underline: (isActive) => `
      px-4 py-2 text-sm font-semibold
      border-b-2 transition-colors
      ${isActive 
        ? 'border-brand text-brand' 
        : 'border-transparent text-muted hover:text-ink'
      }
    `,
    buttons: (isActive) => `
      px-4 py-2 text-sm font-semibold rounded-lg transition-colors
      ${isActive 
        ? 'bg-brand text-white' 
        : 'bg-neutral-100 text-muted hover:text-ink'
      }
    `,
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-5 py-2.5',
  };

  const currentTab = tabs.find(t => t.id === activeTab);

  return (
    <div className={className} {...props}>
      {/* Tab List */}
      <div className={`
        flex ${fullWidth ? 'w-full' : 'inline-flex'}
        ${variants[variant] || variants.default}
      `}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const variantStyle = tabStyles[variant] || tabStyles.default;
          
          return (
            <button
              key={tab.id}
              className={`
                ${variantStyle(isActive)}
                ${sizes[size] || sizes.md}
                ${fullWidth ? 'flex-1' : ''}
                focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2
                transition-all duration-200
              `}
              onClick={() => handleTabChange(tab.id)}
              disabled={tab.disabled}
              aria-selected={isActive}
              role="tab"
            >
              <div className="flex items-center gap-2 justify-center">
                {tab.icon && <span className="shrink-0">{tab.icon}</span>}
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`
                    ml-1 px-2 py-0.5 text-xs rounded-full
                    ${isActive ? 'bg-brand-soft text-brand' : 'bg-neutral-100 text-muted'}
                  `}>
                    {tab.count}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Tab Panel */}
      {currentTab?.content && (
        <div className="mt-4">
          {currentTab.content}
        </div>
      )}
    </div>
  );
};

Tabs.displayName = 'Tabs';

export default Tabs;