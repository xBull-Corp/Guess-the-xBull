use soroban_sdk::contracterror;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ContractError {
    DepositFailed = 300,
    WithdrawFailed = 301,
    GameDoesntExist = 310,
    InvalidWorkerIndex = 320,
    CanNotJoinGame = 330,
    GameHasNotStarted = 340,
    GameAlreadyFinished = 350,
    InvalidProofLen = 360,
    VkParseError = 370,
    VerificationFailed = 380,
    InvalidBetAmount = 390,
    InvalidProof = 400,
    InvalidCaller = 410,
    CardAlreadySet = 420,
}
