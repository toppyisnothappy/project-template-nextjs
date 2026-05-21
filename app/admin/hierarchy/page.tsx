'use client';

import { useMenuOS } from '../../context/MenuOSContext';
import TreeManager from '../../features/menu/components/TreeManager';
import MenuRouteGate from '../../features/menu/components/MenuRouteGate';

export default function HierarchyPage() {
  const {
    flatItems,
    handleAddMenuItem,
    handleUpdateMenuItem,
    handleDeleteMenuItem,
    menus,
    selectedMenuIdForEdit,
    setSelectedMenuIdForEdit,
    handleCreateMenu,
    handleUpdateMenu,
    handleDeleteMenu,
  } = useMenuOS();

  return (
    <MenuRouteGate itemId={12}>
      <div className="p-6">
        <TreeManager
          flatItems={flatItems}
          onAdd={handleAddMenuItem}
          onUpdate={handleUpdateMenuItem}
          onDelete={handleDeleteMenuItem}
          menus={menus}
          selectedMenuIdForEdit={selectedMenuIdForEdit}
          onSelectMenuForEdit={setSelectedMenuIdForEdit}
          onCreateMenu={handleCreateMenu}
          onUpdateMenu={handleUpdateMenu}
          onDeleteMenu={handleDeleteMenu}
        />
      </div>
    </MenuRouteGate>
  );
}
