import type { Metadata } from "next";
export const metadata: Metadata = { title: "About" };
export default function Page() {
  return (
    <main className="page">
      <h1 className="title">About the Libingan ng mga Bayani</h1>
      <div className="mt-5 max-w-prose space-y-4 text-lg">
        <p>The Libingan ng mga Bayani, or Heroes&apos; Cemetery, is the national cemetery of the Philippines in Taguig. It opened in May 1947 as the Republic Memorial Cemetery, for Filipino soldiers who died in the Second World War.</p>
        <p>President Ramon Magsaysay gave it its present name on October 27, 1954. In 1967, Proclamation No. 208 reserved 142 hectares of Fort Bonifacio for it.</p>
        <h2 className="subtitle">About this app</h2>
        <p>This is an independent project. It isn&apos;t run by the Armed Forces of the Philippines or any government office. It lists a small sample of graves, and positions are approximate, so ask the cemetery office if you can&apos;t find a marker.</p>
        <p>Once you have opened the app, search, records and a drawn plan of the cemetery work without a signal. To keep it on your phone, choose Add to Home Screen in your browser menu.</p>
      </div>
    </main>
  );
}
