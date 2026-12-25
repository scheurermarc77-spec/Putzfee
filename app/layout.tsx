import './globals.css'
export const metadata={title:'Putzfee',description:'Gemeinsamer Putzplan mit Kalender und Checklisten',manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'Putzfee'},icons:{icon:'/favicon.svg',apple:'/apple-touch-icon.png'}}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="de-CH"><body>{children}</body></html>}
