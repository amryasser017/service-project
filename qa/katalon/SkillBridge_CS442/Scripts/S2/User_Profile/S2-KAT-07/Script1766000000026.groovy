import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-07 - New password too short
// Technique: BVA min-1 (new password 5) | Data: current=QaPass2026! new=abc12
// Expected: Error toast 'newPassword: Password must have at least 8 characters'
try {
	SB.loginAs(GlobalVariable.S2PW_EMAIL, '/settings')
	SB.type('#cp', GlobalVariable.QA_PASSWORD)
	SB.type('#np', 'abc12')
	SB.clickText('button', 'Change password')
	SB.expectToast('error', 'at least 8 characters')
} finally {
	SB.close()
}
