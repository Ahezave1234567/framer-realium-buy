import * as React from "react";
import { addPropertyControls, ControlType } from "framer";
import { ethers } from "ethers";

// ====== Minimal ABIs ======

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)",
  "function decimals() external view returns (uint8)"
];

// TokenSale: فقط تابع USDT-buy و شاید price
const TOKEN_SALE_ABI = [
  "function buyWithUSDT(uint256 amountUSDT) external",
  "function tokenPriceUSD() public view returns (uint256)",
  "function usdt() public view returns (address)"
];

// ====== Component ======

export function BuyDVT(props) {
  const {
    tokenSaleAddress = "0x3c87689C514EDF1d61d4bCF0EA85fD040507Eef7",
    usdtAddress = "0xB7Ae2a23BfE0c17086C536C92a0Db81a4C316DBf",
    usdtDecimals = 18,
    amountUSDT = 1000,
    buttonLabel = "Buy DVT with USDT",
    accentColor = "#FFD166",
    width,
    height
  } = props;

  const [status, setStatus] = React.useState("Connect wallet to start");
  const [account, setAccount] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  // connect wallet
  async function connect() {
    try {
      if (!window.ethereum) {
        setStatus("No wallet found. Please install MetaMask.");
        return;
      }
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const [acc] = await provider.send("eth_requestAccounts", []);
      setAccount(acc);

      const network = await provider.getNetwork();
      if (network.chainId !== 11155111) {
        setStatus("Please switch network to Sepolia.");
        return;
      }
      setStatus("Wallet connected on Sepolia.");
    } catch (e) {
      setStatus(`Connect error: ${e.message}`);
    }
  }

  async function approveAndBuy() {
    try {
      if (!window.ethereum) {
        setStatus("No wallet found.");
        return;
      }
      setLoading(true);
      setStatus("Preparing...");

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();

      // contracts
      const usdt = new ethers.Contract(usdtAddress, ERC20_ABI, signer);
      const sale = new ethers.Contract(tokenSaleAddress, TOKEN_SALE_ABI, signer);

      // parse amount
      const rawAmount = ethers.utils.parseUnits(String(amountUSDT), usdtDecimals);

      // check allowance
      const owner = await signer.getAddress();
      const allowance = await usdt.allowance(owner, tokenSaleAddress);

      if (allowance.lt(rawAmount)) {
        setStatus("Approving USDT...");
        const tx = await usdt.approve(tokenSaleAddress, rawAmount);
        await tx.wait();
        setStatus("USDT approved.");
      } else {
        setStatus("USDT already approved.");
      }

      // buy
      setStatus("Buying tokens...");
      const buyTx = await sale.buyWithUSDT(rawAmount);
      await buyTx.wait();

      setStatus(`✅ Purchase complete! Hash: ${buyTx.hash}`);
    } catch (e) {
      setStatus(`❌ Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        width,
        height,
        border: "1px solid rgba(255,255,255,0.2)",
        borderRadius: 12,
        padding: 16,
        display: "flex",
        gap: 12,
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(180deg, #0E0E0F 0%, #151515 100%)",
        color: "#eee",
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial"
      }}
    >
      <div style={{ fontSize: 18, fontWeight: 700 }}>Buy DVT on Sepolia</div>
      <div style={{ opacity: 0.8, fontSize: 13, textAlign: "center" }}>
        USDT: {shortAddr(usdtAddress)} • Sale: {shortAddr(tokenSaleAddress)}
      </div>

      {!account ? (
        <button
          onClick={connect}
          style={btnStyle(accentColor)}
        >
          Connect Wallet
        </button>
      ) : (
        <button
          onClick={approveAndBuy}
          disabled={loading}
          style={btnStyle(accentColor, loading)}
        >
          {loading ? "Processing..." : buttonLabel}
        </button>
      )}

      <div
        style={{
          marginTop: 8,
          fontSize: 12,
          lineHeight: 1.5,
          textAlign: "center",
          opacity: 0.9
        }}
      >
        {status}
      </div>
    </div>
  );
}

function btnStyle(color, disabled) {
  return {
    padding: "10px 16px",
    borderRadius: 10,
    border: "none",
    cursor: disabled ? "not-allowed" : "pointer",
    background: color,
    color: "#111",
    fontWeight: 700,
    fontSize: 14,
    minWidth: 220
  };
}

function shortAddr(a = "") {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "-";
}

// Property Controls (نمایش در UI فریمر)
addPropertyControls(BuyDVT, {
  tokenSaleAddress: {
    type: ControlType.String,
    title: "TokenSale",
    defaultValue: "0x3c87689C514EDF1d61d4bCF0EA85fD040507Eef7"
  },
  usdtAddress: {
    type: ControlType.String,
    title: "USDT",
    defaultValue: "0xB7Ae2a23BfE0c17086C536C92a0Db81a4C316DBf"
  },
  usdtDecimals: {
    type: ControlType.Number,
    title: "USDT Decimals",
    defaultValue: 18,
    min: 0,
    max: 18
  },
  amountUSDT: {
    type: ControlType.Number,
    title: "Amount (USDT)",
    defaultValue: 1000,
    min: 1,
    max: 1000000,
    step: 1
  },
  buttonLabel: {
    type: ControlType.String,
    title: "Button Label",
    defaultValue: "Buy DVT with USDT"
  },
  accentColor: {
    type: ControlType.Color,
    title: "Accent",
    defaultValue: "#FFD166"
  }
});