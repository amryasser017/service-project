import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S3-KAT-10 - Send button becomes enabled after 1 character
// Technique: BVA min (1) | Data: 'a'
// Expected: Send enabled
try {
	SB.openChat()
	SB.type(SB.COMPOSER, 'a')
	WebUI.verifyElementClickable(SB.css(SB.SEND))
} finally {
	SB.close()
}
