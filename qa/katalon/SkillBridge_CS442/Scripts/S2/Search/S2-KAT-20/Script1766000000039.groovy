import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-20 - Signed-out visitor sees 'Join to learn' on cards
// Technique: EP (signed out) | Data: /skills
// Expected: Cards show 'Join to learn' link instead of 'Request'
try {
	SB.open('/skills')
	SB.expectText(SB.SKILL_CARD, 'Join to learn')
} finally {
	SB.close()
}
