'use client';

import { useMenuOS } from '../../context/MenuOSContext';
import PermissionsConsole from '../../features/permissions/components/PermissionsConsole';
import MenuRouteGate from '../../features/menu/components/MenuRouteGate';

export default function PermissionsPage() {
  const {
    users,
    groups,
    groupPermissions,
    userOverrides,
    flatItems,
    setUsers,
    setGroups,
    setGroupPermissions,
    setUserOverrides,
    menus,
  } = useMenuOS();

  return (
    <MenuRouteGate itemId={13}>
      <div className="p-6">
        <PermissionsConsole
          users={users}
          groups={groups}
          groupPermissions={groupPermissions}
          userOverrides={userOverrides}
          flatItems={flatItems}
          onUpdateUsers={setUsers}
          onUpdateGroups={setGroups}
          onUpdateGroupPermissions={setGroupPermissions}
          onUpdateUserOverrides={setUserOverrides}
          menus={menus}
        />
      </div>
    </MenuRouteGate>
  );
}
