// src/components/SectorSelector.jsx
// Allow users to select multiple sectors

import { useState } from 'react'
import { Check, X, Briefcase, AlertCircle } from 'lucide-react'
import { getAllSectors } from '../data/sector-documents'
import { Badge, Button } from '../components/ui'

export default function SectorSelector({ selectedSectors = [], onUpdate, maxSectors = 3 }) {
  const [tempSelection, setTempSelection] = useState(selectedSectors)
  const [isOpen, setIsOpen] = useState(false)

  const toggleSector = (sectorId) => {
    if (tempSelection.includes(sectorId)) {
      setTempSelection(tempSelection.filter(id => id !== sectorId))
    } else {
      if (tempSelection.length < maxSectors) {
        setTempSelection([...tempSelection, sectorId])
      }
    }
  }

  const handleSave = () => {
    onUpdate?.(tempSelection)
    setIsOpen(false)
  }

  const handleClear = () => {
    setTempSelection([])
  }

  return (
    <div className="space-y-3">
      {/* Selected sectors display */}
      <div className="flex items-center flex-wrap gap-2">
        {selectedSectors.length === 0 ? (
          <span className="text-sm text-muted">No sectors selected</span>
        ) : (
          selectedSectors.map((sectorId) => {
            const sector = getAllSectors().find(s => s.id === sectorId)
            return (
              <Badge key={sectorId} variant="primary" size="md">
                {sector?.emoji} {sector?.label}
              </Badge>
            )
          })
        )}
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setIsOpen(!isOpen)}
          className="text-xs"
        >
          {isOpen ? 'Close' : selectedSectors.length > 0 ? 'Change' : 'Select sectors'}
        </Button>
      </div>

      {/* Selection modal */}
      {isOpen && (
        <div className="border border-neutral-200 rounded-xl p-5 bg-white animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-semibold text-ink">Select Your Sectors</h4>
              <p className="text-xs text-muted">
                Select up to {maxSectors} sectors that apply to your business
              </p>
            </div>
            <button onClick={handleClear} className="text-xs text-muted hover:text-ink">
              Clear all
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {getAllSectors().map((sector) => {
              const isSelected = tempSelection.includes(sector.id)
              const isDisabled = !isSelected && tempSelection.length >= maxSectors
              
              return (
                <button
                  key={sector.id}
                  onClick={() => toggleSector(sector.id)}
                  disabled={isDisabled}
                  className={`
                    px-3 py-2.5 text-xs font-medium rounded-lg border-2 text-left transition-all
                    ${isSelected 
                      ? 'border-brand bg-brand-soft text-brand' 
                      : isDisabled
                        ? 'border-neutral-200 text-muted opacity-50 cursor-not-allowed'
                        : 'border-neutral-200 text-muted hover:border-neutral-300 hover:text-ink'
                    }
                  `}
                >
                  <div className="flex items-center justify-between">
                    <span>
                      <span className="mr-1.5">{sector.emoji}</span>
                      {sector.label}
                    </span>
                    {isSelected && <Check size={14} className="text-brand" />}
                  </div>
                  <span className="text-[10px] text-muted block mt-0.5">
                    {sector.category}
                  </span>
                </button>
              )
            })}
          </div>

          {tempSelection.length >= maxSectors && (
            <div className="mt-3 text-xs text-amber-600 flex items-center gap-1">
              <AlertCircle size={14} /> Maximum {maxSectors} sectors selected
            </div>
          )}

          <div className="flex gap-3 mt-4 pt-4 border-t border-neutral-100">
            <Button variant="secondary" size="sm" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>
              Save {tempSelection.length} sector{tempSelection.length > 1 ? 's' : ''}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}