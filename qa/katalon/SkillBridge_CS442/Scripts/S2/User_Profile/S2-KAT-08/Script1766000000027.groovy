import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-08 - Change password then change it back
// Technique: EP valid | Data: QaPass2026! -> TempPass2026 -> QaPass2026!
// Expected: Toast 'Password changed' twice
try {
	SB.loginAs(GlobalVariable.S2PW_EMAIL, '/settings')
	SB.type('#cp', GlobalVariable.QA_PASSWORD)
	SB.type('#np', 'TempPass2026')
	SB.clickText('button', 'Change password')
	SB.expectToast('success', 'Password changed')
	SB.type('#cp', 'TempPass2026')
	SB.type('#np', GlobalVariable.QA_PASSWORD)
	SB.clickText('button', 'Change password')
	SB.expectToast('success', 'Password changed')
} finally {
	SB.close()
}
