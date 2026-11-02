import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { Link } from 'react-router-dom';
import type { CircleMarker as LeafletCircleMarker, LatLngBoundsExpression } from 'leaflet';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LiveDriver } from '@/modules/admin/type';

type Positioned = LiveDriver & { position: NonNullable<LiveDriver['position']> };

const MINNA: [number, number] = [9.6139, 6.5569];

export interface LiveDriverMapProps {
  drivers: LiveDriver[];
  selectedId: string | null;
  color: (driver: LiveDriver) => string;
  label: (driver: LiveDriver) => string;
  isStale: (driver: LiveDriver) => boolean;
  vehicleName: (driver: LiveDriver) => string;
  since: (iso: string | null) => string;
}

/** Fit to the fleet once on first data; after that the admin controls the view. */
function FitOnce({ drivers }: { drivers: Positioned[] }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !drivers.length) return;
    done.current = true;
    const bounds: LatLngBoundsExpression = drivers.map((d) => [d.position.lat, d.position.lng]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [drivers, map]);
  return null;
}

/** Fly to and open the popup of the driver picked from the list. */
function FocusDriver({
  driver,
  markers,
}: {
  driver: Positioned | null;
  markers: MutableRefObject<Record<string, LeafletCircleMarker | null>>;
}) {
  const map = useMap();
  const id = driver?.driverId;
  useEffect(() => {
    if (!driver) return;
    map.flyTo([driver.position.lat, driver.position.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
    const t = setTimeout(() => markers.current[driver.driverId]?.openPopup(), 650);
    return () => clearTimeout(t);
    // Only re-run when the selection changes, not on every position poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map]);
  return null;
}

/** Leaflet measures its container once; re-measure when the layout settles or resizes. */
function InvalidateOnResize() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

export function LiveDriverMap({ drivers, selectedId, color, label, isStale, vehicleName, since }: LiveDriverMapProps) {
  const markers = useRef<Record<string, LeafletCircleMarker | null>>({});
  const positioned = drivers.filter((d): d is Positioned => d.position != null);
  const selected = positioned.find((d) => d.driverId === selectedId) ?? null;

  return (
    <MapContainer center={MINNA} zoom={12} scrollWheelZoom className="z-0 h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <InvalidateOnResize />
      <FitOnce drivers={positioned} />
      <FocusDriver driver={selected} markers={markers} />

      {positioned.map((d) => {
        const fill = color(d);
        const isSelected = d.driverId === selectedId;
        return (
          <CircleMarker
            key={d.driverId}
            ref={(m) => {
              markers.current[d.driverId] = m;
            }}
            center={[d.position.lat, d.position.lng]}
            radius={isSelected ? 11 : 8}
            pathOptions={{
              color: isSelected ? '#111827' : '#ffffff',
              weight: isSelected ? 3 : 2,
              fillColor: fill,
              fillOpacity: isStale(d) ? 0.5 : 0.95,
            }}>
            <Popup>
              <div className="min-w-[200px] space-y-1 text-[13px] text-gray-800">
                <div className="text-sm font-semibold">{d.name ?? 'Unnamed'}</div>
                <div className="text-gray-500">
                  {vehicleName(d)}
                  {d.vehiclePlate ? ` · ${d.vehiclePlate}` : ''}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full" style={{ background: fill }} />
                  <span style={{ color: fill }} className="font-semibold">
                    {label(d)}
                  </span>
                  {d.heldOrders ? (
                    <span className="text-gray-500">
                      · {d.heldOrders} order{d.heldOrders > 1 ? 's' : ''}
                    </span>
                  ) : null}
                </div>
                <div className="text-gray-500">
                  Location {since(d.position.recordedAt)}
                  {d.position.source === 'last-known' ? ' (last known)' : ''}
                </div>
                {d.phone ? (
                  <div>
                    <a href={`tel:${d.phone}`} className="text-aiko-green-600">
                      {d.phone}
                    </a>
                  </div>
                ) : null}
                <Link to={`/users/${d.userId}`} className="inline-block pt-1 font-semibold text-aiko-green-600 hover:underline">
                  Open profile →
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
