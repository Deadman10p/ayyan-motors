import type { Car } from "./data";

// Separate new links from previously cached, broken cards. Keep tracking and
// customer-specific query strings out of links copied from detail pages.
export function listingLink(car:Car) {
  const url = new URL("/car/" + encodeURIComponent(car.id), window.location.origin);
  if (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname)) url.protocol = "https:";
  const source = car.gallery[0]?.src || car.image || "";
  let version = 2;
  for (let i=0; i<source.length; i++) version = (Math.imul(version,31) + source.charCodeAt(i)) >>> 0;
  url.searchParams.set("v","2-" + version.toString(36));
  return url.toString();
}

export async function shareVehicle(car: Car, notify: (message:string)=>void) {
  const url = listingLink(car);
  if (navigator.share) {
    try {
      await navigator.share({title:car.name, url});
      return;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify("Vehicle link copied.");
  } catch {
    window.prompt("Copy this vehicle link",url);
  }
}
