"use client"

import { signOut } from "next-auth/react"
import { useState } from "react"
import { toast } from "sonner"
import { deleteAccount } from "../_actions/delete-account"
import { DELETE_ACCOUNT_CONFIRMATION } from "../_constants/account"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"
import { Input } from "./ui/input"

const DeleteAccountDialog = () => {
  const [confirmation, setConfirmation] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const result = await deleteAccount(confirmation)
      if (!result.success) {
        toast.error(result.error)
        setIsDeleting(false)
        return
      }
      toast.success("Conta excluída.")
      await signOut({ callbackUrl: "/" })
    } catch (error) {
      console.error(error)
      toast.error("Erro ao excluir a conta. Tente novamente.")
      setIsDeleting(false)
    }
  }

  return (
    <Dialog onOpenChange={() => setConfirmation("")}>
      <DialogTrigger asChild>
        <Button variant="destructive" className="w-full">
          Excluir conta
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[90%]">
        <DialogHeader>
          <DialogTitle>Excluir a sua conta?</DialogTitle>
          <DialogDescription>
            Isso apaga a sua conta, todos os seus agendamentos (inclusive os
            futuros) e as suas avaliações. Não dá para desfazer.
          </DialogDescription>
        </DialogHeader>
        <label className="space-y-2 text-sm">
          <span>
            Digite <strong>{DELETE_ACCOUNT_CONFIRMATION}</strong> para
            confirmar:
          </span>
          <Input
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
        </label>
        <DialogFooter>
          <Button
            variant="destructive"
            className="w-full"
            disabled={
              confirmation !== DELETE_ACCOUNT_CONFIRMATION || isDeleting
            }
            onClick={handleDelete}
          >
            {isDeleting ? "Excluindo..." : "Excluir conta definitivamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DeleteAccountDialog
