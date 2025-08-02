use solana_program::{
    account_info::{next_account_info, AccountInfo},
    entrypoint::ProgramResult,
    entrypoint,
    msg,
    pubkey::Pubkey,
    program_error::ProgramError,
    program::invoke_signed,
    system_instruction,
    sysvar::{rent::Rent, Sysvar},
};

use borsh::{BorshDeserialize, BorshSerialize};

entrypoint!(process_instruction);

#[derive(BorshDeserialize, BorshSerialize, Debug)] 
pub struct Todo {
    title: String,
    completed: bool,
}

pub fn process_instruction(
    program_id: &Pubkey,
    accounts: &[AccountInfo],
    instruction_data: &[u8]
) -> ProgramResult {
    let mut account_iter = accounts.iter();

    let user = next_account_info(&mut account_iter)?;
    let pda_account = next_account_info(&mut account_iter)?;
    let system_program = next_account_info(&mut account_iter)?;

    // Deserialize the incoming Todo struct
    let todo = Todo::try_from_slice(instruction_data)?;

    // Derive PDA and bump
    let seed = &[b"todo", user.key.as_ref()];
    let (pda, bump) = Pubkey::find_program_address(seed, program_id);

    if *pda_account.key != pda {
        msg!("Provided PDA does not match derived PDA");
        return Err(ProgramError::InvalidArgument);
    }

    // Calculate rent-exempt space
    let rent = Rent::get()?;
    let size = borsh::to_vec(&todo)?.len();
    let rent_lamports = rent.minimum_balance(size);

    let seeds: &[&[u8]] = &[b"todo", user.key.as_ref(), &[bump]];

    // Create PDA account
    invoke_signed(
        &system_instruction::create_account(
            user.key,
            pda_account.key,
            rent_lamports,
            size as u64,
            program_id
        ),
        &[user.clone(), pda_account.clone(), system_program.clone()],
        &[seeds],
    )?;

    // Write todo data into the account
    let mut pda_data = pda_account.try_borrow_mut_data()?;
    todo.serialize(&mut *pda_data)?;

    msg!("Todo saved: {:?}", todo);

    Ok(())
}
