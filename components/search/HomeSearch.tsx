import { Search } from "lucide-react";
import { searchTowns } from "@/lib/config/site";

// A plain form, so it works before any JavaScript loads.
export default function HomeSearch() {
  return (
    <form action="/search" role="search" className="flex items-stretch rounded-sm border border-snow/25 bg-void/60 backdrop-blur-md focus-within:border-snow/70">
      <label htmlFor="home-search" className="sr-only">Search homes by town or address</label>
      <input
        id="home-search"
        name="location"
        list="home-towns"
        placeholder="Search by town or address"
        className="min-w-0 flex-1 bg-transparent px-5 py-4 text-base text-snow placeholder:text-ash focus:outline-none"
      />
      <datalist id="home-towns">
        {searchTowns.map((t) => <option key={t} value={t} />)}
      </datalist>
      <button type="submit" aria-label="Search" className="m-1.5 flex w-12 items-center justify-center rounded-sm bg-snow text-void transition-brand hover:bg-white">
        <Search size={20} />
      </button>
    </form>
  );
}
