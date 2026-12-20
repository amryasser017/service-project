import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-04 - Email without domain
// Technique: EP invalid | Data: sara@ / SkillBridge2026!
// Expected: Alert containing 'valid email address'
try {
	SB.loginUI('sara@', 'SkillBridge2026!')
	SB.expectText(SB.ERROR, 'valid email address')
} finally {
	SB.close()
}
