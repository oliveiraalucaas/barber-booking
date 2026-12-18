import Link from "next/link"
import { Card, CardContent } from "./ui/card"

const Footer = () => {
  return (
    <footer>
      <Card>
        <CardContent className="flex flex-col gap-2 px-5 py-6 text-sm text-gray-400">
          <p>
            © {new Date().getFullYear()}{" "}
            <span className="font-bold">Barber Booking</span>
          </p>
          <nav className="flex gap-4">
            <Link href="/privacidade" className="hover:underline">
              Política de privacidade
            </Link>
            <Link href="/termos" className="hover:underline">
              Termos de uso
            </Link>
          </nav>
        </CardContent>
      </Card>
    </footer>
  )
}

export default Footer
