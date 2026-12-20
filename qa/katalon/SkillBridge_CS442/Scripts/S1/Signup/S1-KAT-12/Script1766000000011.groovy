import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-12 - Name of exactly 60 characters
// Technique: BVA max (60) | Data: 'K' x 60
// Expected: Account created; /onboarding
try {
	SB.register('K' * 60, SB.uniqueEmail('kat12'), 'Welcome2026')
	SB.expectUrl('/onboarding')
} finally {
	SB.close()
}
