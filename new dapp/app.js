const CONTRACT_ADDRESS = "0xC0246B76d4448Ad9fb92f0d7C7D33A2733b6f45E"; // عنوان العقد الذي نسخته من Remix
const CONTRACT_ABI = [
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "voter",
				"type": "address"
			}
		],
		"name": "giveRightToVote",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "string[]",
				"name": "proposalNames",
				"type": "string[]"
			}
		],
		"stateMutability": "nonpayable",
		"type": "constructor"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "proposal",
				"type": "uint256"
			}
		],
		"name": "vote",
		"outputs": [],
		"stateMutability": "nonpayable",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "chairperson",
		"outputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "uint256",
				"name": "",
				"type": "uint256"
			}
		],
		"name": "proposals",
		"outputs": [
			{
				"internalType": "string",
				"name": "name",
				"type": "string"
			},
			{
				"internalType": "uint256",
				"name": "voteCount",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [
			{
				"internalType": "address",
				"name": "",
				"type": "address"
			}
		],
		"name": "voters",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "weight",
				"type": "uint256"
			},
			{
				"internalType": "bool",
				"name": "voted",
				"type": "bool"
			},
			{
				"internalType": "address",
				"name": "delegate",
				"type": "address"
			},
			{
				"internalType": "uint256",
				"name": "vote",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "winnerName",
		"outputs": [
			{
				"internalType": "string",
				"name": "winnerName_",
				"type": "string"
			}
		],
		"stateMutability": "view",
		"type": "function"
	},
	{
		"inputs": [],
		"name": "winningProposal",
		"outputs": [
			{
				"internalType": "uint256",
				"name": "winningProposal_",
				"type": "uint256"
			}
		],
		"stateMutability": "view",
		"type": "function"
	}
];
const PROPOSALS_COUNT = 3; 

let provider; // مزود الخدمة (MetaMask)
let signer;   // المُوقع (المرسل للمعاملات)
let contract; // كائن العقد للتفاعل معه
let EtherscanBaseUrl = "https://sepolia.etherscan.io"; 


// وظيفة عرض رسالة في واجهة المستخدم (محدثة)
function updateOutput(message, type = 'loading') {
    const outputElement = document.getElementById('output');
    outputElement.innerHTML = message;
    
    // إزالة الأصناف القديمة وإضافة الصنف الجديد
    outputElement.className = ''; 
    outputElement.classList.add(`message-${type}`);
}

///////////////////////////////////////////////////

// وظيفة الاتصال بـ MetaMask
async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            updateOutput("⏳ جارٍ الاتصال بالمحفظة...", 'loading');
            
            await window.ethereum.request({ method: 'eth_requestAccounts' });

            provider = new ethers.providers.Web3Provider(window.ethereum);
            signer = provider.getSigner();
            contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

            const address = await signer.getAddress();
            document.getElementById('wallet-status').innerText = `✅ متصل: ${address}`;
            updateOutput("✅ تم الاتصال بالعقد بنجاح. يمكنك الآن التفاعل.", 'success');
            
        } catch (error) {
            console.error("حدث خطأ أثناء الاتصال بـ MetaMask:", error);
            document.getElementById('wallet-status').innerText = `❌ فشل الاتصال`;
            updateOutput(`❌ خطأ في الاتصال: ${error.message}`, 'error');
        }
    } else {
        alert("الرجاء تثبيت MetaMask للمتابعة!");
        updateOutput("❌ الرجاء تثبيت MetaMask للمتابعة!", 'error');
    }
}

// 1. منح حق التصويت (giveRightToVote)
async function giveRight() {
    if (!contract) return updateOutput("❌ الرجاء الاتصال بالمحفظة أولاً.", 'error');
    
    const voterAddress = document.getElementById('voterAddress').value.trim();
    if (!voterAddress) return updateOutput("❌ الرجاء إدخال عنوان المصوت.", 'error');
    
    try {
        updateOutput(`⏳ إرسال معاملة منح حق التصويت لـ ${voterAddress}... (انتظر تأكيد MetaMask)`, 'loading');
        
        const tx = await contract.giveRightToVote(voterAddress);
        await tx.wait(); 
        
        updateOutput(`✅ تم منح حق التصويت بنجاح! رقم المعاملة: <a href="${EtherscanBaseUrl}/tx/${tx.hash}" target="_blank">${tx.hash.substring(0, 10)}...</a>`, 'success');
        
    } catch (error) {
        console.error("خطأ في منح حق التصويت:", error);
        updateOutput(`❌ فشلت العملية: ${error.reason || error.message}`, 'error');
    }
}

// 2. التصويت (vote)
async function castVote() {
    if (!contract) return updateOutput("❌ الرجاء الاتصال بالمحفظة أولاً.", 'error');
    
    const proposalIndex = document.getElementById('proposalIndex').value;
    const index = parseInt(proposalIndex);

    if (isNaN(index) || index < 0 || index >= PROPOSALS_COUNT) {
        return updateOutput(`❌ الرجاء إدخال رقم مقترح صحيح بين 0 و ${PROPOSALS_COUNT - 1}.`, 'error');
    }

    try {
        updateOutput(`⏳ إرسال معاملة التصويت للمقترح رقم ${index}... (انتظر تأكيد MetaMask)`, 'loading');
        
        const tx = await contract.vote(index);
        await tx.wait(); 
        
        updateOutput(`✅ تم التصويت بنجاح للمقترح رقم ${index}! رقم المعاملة: <a href="${EtherscanBaseUrl}/tx/${tx.hash}" target="_blank">${tx.hash.substring(0, 10)}...</a>`, 'success');
        
    } catch (error) {
        console.error("خطأ في التصويت:", error);
        updateOutput(`❌ فشلت العملية: ${error.reason || error.message}`, 'error');
    }
}

// 3. عرض الفائز (winnerName)
async function getWinner() {
    if (!contract) return updateOutput("❌ الرجاء الاتصال بالمحفظة أولاً.", 'error');

    try {
        updateOutput("⏳ جارٍ استرجاع اسم الفائز...", 'loading');

        // 1. استرجاع القيمة. إذا كانت الدالة ترجع 'string'،
        //    فإن ethers.js ستعالجها تلقائياً كـ String.
        const winnerName = await contract.winnerName();
        
        // 2. التحقق من أن القيمة ليست فارغة
        if (!winnerName || winnerName.trim().length === 0) {
             updateOutput("⚠️ لم يتم تحديد فائز بعد أو لا يوجد أصوات.", 'loading');
        } else {
             updateOutput(`🏆 الفائز هو: <strong>${winnerName}</strong>!`, 'success');
        }

    } catch (error) {
        console.error("خطأ في استرجاع الفائز:", error);
        updateOutput(`❌ فشلت العملية: ${error.reason || error.message}`, 'error');
    }
}
// ⬅️ إعداد الرسالة الابتدائية عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    updateOutput("نتائج العمليات ستظهر هنا...", 'loading');
});