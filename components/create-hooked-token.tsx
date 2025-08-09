"use client"

import { useCallback, useMemo, useState } from "react"
import { useConnection, useWallet } from "@solana/wallet-adapter-react"
import { PublicKey } from "@solana/web3.js"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { createHookedMintAndMintTo, persistMintHookMeta } from "@/lib/solana-hooks"
import { Badge } from "@/components/ui/badge"

export default function CreateHookedToken() {
  const { connection } = useConnection()
  const { publicKey, signTransaction, sendTransaction } = useWallet()
  const { toast } = useToast()

  const [name, setName] = useState("Hooked Token")
  const [symbol, setSymbol] = useState("HOOK")
  const [decimals, setDecimals] = useState(6)
  const [initialSupply, setInitialSupply] = useState(1_000_000)
  const [hookProgramId, setHookProgramId] = useState("")

  const connected = !!publicKey && !!signTransaction && !!sendTransaction

  const onCreate = useCallback(async () => {
    if (!connected) {
      toast({ title: "Connect your wallet", description: "Please connect your wallet to continue.", variant: "destructive" })
      return
    }
    try {
      const hookProgram = new PublicKey(hookProgramId)
      const res = await createHookedMintAndMintTo({
        connection,
        walletPublicKey: publicKey!,
        signAndSend: async (tx) => {
          const signed = await signTransaction!(tx)
          const sig = await connection.sendRawTransaction(signed.serialize())
          await connection.confirmTransaction(sig, "confirmed")
          return sig
        },
        params: {
          decimals,
          mintAmount: BigInt(initialSupply) * BigInt(10 ** decimals),
          hookProgramId: hookProgram,
          name,
          symbol,
        },
      })

      // Store simple metadata locally for convenience
      persistMintHookMeta(res.mint.toBase58(), hookProgram.toBase58(), {
        name,
        symbol,
        decimals,
      })

      toast({
        title: "Created hooked mint",
        description: `Mint: ${res.mint.toBase58()}`,
      })
    } catch (e: any) {
      toast({
        title: "Failed to create hooked mint",
        description: e?.message ?? "Unknown error",
        variant: "destructive",
      })
    }
  }, [connected, connection, publicKey, signTransaction, hookProgramId, decimals, initialSupply, name, symbol, toast])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create a Token-2022 with Transfer Hook</CardTitle>
        <CardDescription>
          Provide your Transfer Hook Program ID, and we&apos;ll create a Token-2022 mint with the Transfer Hook extension and mint supply to your wallet.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Hooked Token" />
        </div>
        <div className="grid gap-2">
          <Label>Symbol</Label>
          <Input value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="HOOK" />
        </div>
        <div className="grid gap-2">
          <Label>Decimals</Label>
          <Input type="number" min={0} max={9} value={decimals} onChange={(e) => setDecimals(Number(e.target.value || 0))} />
        </div>
        <div className="grid gap-2">
          <Label>Initial Supply (human-readable)</Label>
          <Input type="number" min={0} value={initialSupply} onChange={(e) => setInitialSupply(Number(e.target.value || 0))} />
        </div>
        <div className="grid gap-2">
          <Label>Transfer Hook Program ID</Label>
          <Input value={hookProgramId} onChange={(e) => setHookProgramId(e.target.value)} placeholder="Enter a deployed program ID on devnet" />
          <div className="text-xs text-muted-foreground">
            Ensure the hook program is deployed on devnet. This UI will include it as a remaining account for transfers.
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Badge variant="secondary">Network: devnet</Badge>
          <Badge variant="outline">Token-2022</Badge>
        </div>
      </CardContent>
      <CardFooter className="justify-end">
        <Button onClick={onCreate} disabled={!connected || !hookProgramId}>
          Create Hooked Mint
        </Button>
      </CardFooter>
    </Card>
  )
}
