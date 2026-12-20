import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-10 - Sign in with a suspended account
// Technique: EP invalid (suspended) | Data: qa.suspended@skillbridge.dev / QaPass2026!
// Expected: Alert 'This account is suspended. Contact the SkillBridge team.'
try {
	SB.loginUI('qa.suspended@skillbridge.dev', GlobalVariable.QA_PASSWORD)
	SB.expectText(SB.ERROR, 'suspended')
} finally {
	SB.close()
}
