"use client"

import SignInDialog from "./sign-in-dialog"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogTrigger } from "./ui/dialog"

interface SignInPromptProps {
  message: string
}

// Convite para entrar, usado em páginas que precisam de login
const SignInPrompt = ({ message }: SignInPromptProps) => {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <p className="text-gray-400">{message}</p>
      <Dialog>
        <DialogTrigger asChild>
          <Button>Fazer login</Button>
        </DialogTrigger>
        <DialogContent className="w-[90%]">
          <SignInDialog />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default SignInPrompt
