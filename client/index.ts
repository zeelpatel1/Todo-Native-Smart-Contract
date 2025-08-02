import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  sendAndConfirmTransaction,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import * as borsh from "borsh";
import { Buffer } from "buffer";

class Todo {
    title:String;
    completed:number;

    constructor(props:{title:string,completed:number}) {
        this.title = props.title;
        this.completed = props.completed;
    }
}

const schema = new Map([
    [Todo, {
        kind: "struct",
        fields: [
            ["title", "string"],
            ["completed", "u8"]
        ]
    }]
]);

const todo = new Todo({ title: "Buy milk", completed: 0 });
const data=borsh.serialize(schema,todo)
const instructionData=Buffer.from(data)

const PROGRAM_ID=new PublicKey("dPk9FhqEJiy9Mu5dxriWDxCbAV4NzdpefD9X5e7buHo");

async function main(){

    const connection=new Connection("https://api.devnet.solana.com","confirmed")
    const walletKey=Keypair.generate()

    const airdropSign=await connection.requestAirdrop(walletKey.publicKey,2*LAMPORTS_PER_SOL)
    await connection.confirmTransaction(airdropSign)
    console.log("User pubkey:", walletKey.publicKey.toBase58());

    const [pda,bump]=PublicKey.findProgramAddressSync(
        [Buffer.from('todo'),walletKey.publicKey.toBuffer()],
        PROGRAM_ID
    )
    console.log("PDA:",pda.toBase58())

    const instruction=new TransactionInstruction({
        programId:PROGRAM_ID,
        keys:[
            {
                pubkey:walletKey.publicKey,
                isSigner:true,
                isWritable:false
            },
            {
                pubkey:pda,
                isSigner:false,
                isWritable:true
            },
            {
                pubkey:SystemProgram.programId,
                isSigner:false,
                isWritable:false
            }
        ],
        data:Buffer.from(instructionData)
    })

    const tx=new Transaction().add(instruction)
    const sig=await sendAndConfirmTransaction(connection,tx,[walletKey])
    console.log("Tx Signature:", sig);
}

main().catch(console.error)