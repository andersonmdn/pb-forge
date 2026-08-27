import { APP_VERSION } from '../lib/version';

export default function VersionBadge() {
  return (
    <div className="version-badge" title={`PB Forge v${APP_VERSION}`}>
      v{APP_VERSION}
    </div>
  );
}
