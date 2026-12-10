"use client";

import dynamic from "next/dynamic";

// Os dados vivem no IndexedDB do telemóvel, por isso a app só é desenhada no browser.
const App = dynamic(() => import("./App"), { ssr: false });

export default function ClientApp() {
  return <App />;
}
