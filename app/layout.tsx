import './globals.css'
export const metadata={title:'Putzfee',description:'Gemeinsamer Putzplan mit Kalender und Checklisten',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="de-CH"><body>{children}</body></html>}
